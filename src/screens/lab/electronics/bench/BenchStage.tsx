/**
 * Electronics Workbench lab — the display of every bench page: the lesson's
 * panels stacked top to bottom, and under them the drawing's KEY (owner rule
 * 2026-11-12: a drawing always carries its key), inline and in FULL SCREEN.
 *
 * The split between drawing and key is the Grounding lab's own (art/sharedB:
 * splitStage), and the key strip looks and behaves like that lab's: a small
 * drawn mark per line, scrolling inside the display with every line still
 * there. The strip itself is this lab's (KeyStripEW, bench/keyStrip.ts): a
 * key line here takes as many lines as it needs, where the shared strip cuts
 * a line after two (seen in the browser 2026-12-15).
 *
 * The whole drawing is one accessible image whose label is the bench's spoken
 * summary; the KEY is read as text after it.
 *
 * The guide's `drawing` spot is the WHOLE drawing whenever a panel has no spot
 * of its own (stageFit.ts, wholeDrawing): a card about "the circuit and the
 * graph" then lights both and sits clear of both.
 *
 * The split's two rules (the drawing's least share; a short glass scrolls the
 * drawing, it never squeezes a panel) are bench/stageFit.ts, with the reasons.
 * FULL SCREEN shows the drawing whole.
 */
import { useMemo, useState, type ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { fonts } from '../../../../theme/tokens';
import { useStageTextScale } from '../../rack/stageAspect';
import { WalkAnchor } from '../../../../features/lab/walkthrough/WalkAnchor';
import { splitStage } from '../../grounding/art/sharedB/fit';
import { INK, type KeyCellSpec } from '../../grounding/art/sharedB/parts';
import type { BenchPanel, KeyCell } from './benchTypes';
import { keyLayoutEW } from './keyStrip';
import { KeyStripEW } from './KeyStripEW';
import { drawingAnchorOf, sceneFit, sceneFloor, wholeDrawing } from './stageFit';

export type BenchStageProps = {
  w: number;
  h: number;
  panels: readonly BenchPanel[];
  summary: string;
  keyItems: readonly string[];
  keyCells: readonly KeyCell[];
  keyHere?: readonly boolean[];
  /** The KEY's walkthrough anchor (`ew.NN.key`). */
  keyAnchor: `${string}.${string}`;
};

/** Each panel's height: the drawing's height shared out by `flex`, no panel under its `minH` while there is room. */
export function panelHeights(panels: readonly BenchPanel[], total: number, ts: number): number[] {
  if (!panels.length) return [];
  const flex = panels.map((p) => (p.flex && p.flex > 0 ? p.flex : 1));
  const sum = flex.reduce((a, b) => a + b, 0);
  let hs = flex.map((f) => (total * f) / sum);
  const mins = panels.map((p) => (p.minH ?? 0) * ts);
  const minSum = mins.reduce((a, b) => a + b, 0);
  if (minSum > 0 && minSum <= total) {
    // lift any panel under its minimum, taking the height from the panels with room to spare
    let need = 0;
    let spare = 0;
    hs.forEach((x, i) => {
      if (x < mins[i]) need += mins[i] - x;
      else spare += x - mins[i];
    });
    if (need > 0 && spare > 0) {
      const k = Math.min(1, need / spare);
      hs = hs.map((x, i) => (x < mins[i] ? mins[i] : x - (x - mins[i]) * k));
    }
  }
  return hs;
}

export function BenchStage({ w, h, panels, summary, keyItems, keyCells, keyHere, keyAnchor }: BenchStageProps) {
  const ts = useStageTextScale();
  const minScene = useMemo(() => panels.reduce((s, p) => s + (p.minH ?? 0) * ts, 0), [panels, ts]);
  // The drawing takes at least SCENE_SHARE of the glass (a long KEY scrolls in what is left): with only the panels'
  // least heights, a graph under a schematic was drawn at its smallest on every phone (seen 2026-12-15, Lesson 9).
  const floor = sceneFloor(h, minScene);
  const S = useMemo(() => splitStage(w, h, ts, keyItems.length, keyItems, floor), [w, h, ts, keyItems, floor]);
  // The KEY's own layout: every line whole, in the height the shared split gives the key (it scrolls in there).
  const K = useMemo(() => keyLayoutEW(w, ts, keyItems), [w, ts, keyItems]);
  // A short glass: the panels keep their least heights and the drawing scrolls (see the header).
  const { short, full: sceneH } = sceneFit(S.scene.h, minScene);
  const heights = useMemo(() => panelHeights(panels, sceneH, ts), [panels, sceneH, ts]);
  const [atEnd, setAtEnd] = useState(false);
  // The guide's `drawing` spot (stageFit.ts, wholeDrawing): the whole drawing when a panel has no spot of its own.
  const drawingAnchor = drawingAnchorOf(keyAnchor);
  const whole = wholeDrawing(panels.map((p) => p.anchor), drawingAnchor);
  const cells = useMemo<KeyCellSpec[]>(() => keyCells.map((c, i) => ({ here: keyHere ? keyHere[i] !== false : true, swatch: c.swatch, letter: c.letter, letterColor: c.letterColor })), [keyCells, keyHere]);
  return (
    <View style={{ width: w, height: h, backgroundColor: INK.glass }}>
      <WholeAnchor id={whole ? drawingAnchor : null} w={w} h={S.scene.h}>
        <SceneBox w={w} shown={S.scene.h} full={sceneH} short={short} ts={ts} atEnd={atEnd} onEnd={setAtEnd} summary={summary}>
          {panels.map((p, i) => {
            const ph = heights[i] ?? 0;
            const body = p.render(w, ph, ts);
            return p.anchor && !(whole && p.anchor === drawingAnchor) ? (
              <WalkAnchor key={p.id} id={p.anchor} style={{ width: w, height: ph }}>
                {body}
              </WalkAnchor>
            ) : (
              <View key={p.id} style={{ width: w, height: ph }}>
                {body}
              </View>
            );
          })}
        </SceneBox>
      </WholeAnchor>
      <WalkAnchor id={keyAnchor} style={{ width: w, height: S.key.shown }}>
        <KeyStripEW w={w} layout={K} shown={S.key.shown} ts={ts} items={keyItems} cells={cells} />
      </WalkAnchor>
    </View>
  );
}

/** The whole drawing as the guide's `drawing` spot (or nothing extra, when every panel is its own spot). */
function WholeAnchor({ id, w, h, children }: { id: `${string}.${string}` | null; w: number; h: number; children: ReactNode }) {
  if (!id) return <>{children}</>;
  return (
    <WalkAnchor id={id} style={{ width: w, height: h }}>
      {children}
    </WalkAnchor>
  );
}

/** The drawing's area: the panels as they are, or on a short glass the panels at their least heights, scrolling. */
function SceneBox({
  w,
  shown,
  full,
  short,
  ts,
  atEnd,
  onEnd,
  summary,
  children,
}: {
  w: number;
  shown: number;
  full: number;
  short: boolean;
  ts: number;
  atEnd: boolean;
  onEnd: (v: boolean) => void;
  summary: string;
  children: ReactNode;
}) {
  if (!short) {
    return (
      <View accessible accessibilityRole="image" accessibilityLabel={summary} style={{ width: w, height: shown }}>
        {children}
      </View>
    );
  }
  return (
    <View style={{ width: w, height: shown }}>
      <ScrollView
        nestedScrollEnabled
        showsVerticalScrollIndicator
        scrollEventThrottle={64}
        // A new or taller drawing starts with more to see (a remount after the glass grew and shrank keeps `atEnd`
        // in BenchStage, so ▼ MORE stayed hidden; bug hunt 2026-12-15). Same rule as KeyStripEW's strip.
        onContentSizeChange={() => onEnd(false)}
        onScroll={(e) => {
          const { contentOffset, layoutMeasurement, contentSize } = e.nativeEvent;
          const end = contentOffset.y + layoutMeasurement.height >= contentSize.height - 4;
          if (end !== atEnd) onEnd(end);
        }}
        style={{ width: w, height: shown }}
      >
        <View accessible accessibilityRole="image" accessibilityLabel={summary} style={{ width: w, height: full }}>
          {children}
        </View>
      </ScrollView>
      {atEnd ? null : (
        <View pointerEvents="none" style={{ position: 'absolute', right: 6 * ts, bottom: 4 * ts, paddingHorizontal: 6 * ts, paddingVertical: 2 * ts, borderRadius: 4, backgroundColor: INK.keyBg }}>
          <Text allowFontScaling={false} style={{ color: INK.amber, fontFamily: fonts.mono, fontSize: 10 * ts }}>▼ MORE</Text>
        </View>
      )}
    </View>
  );
}
