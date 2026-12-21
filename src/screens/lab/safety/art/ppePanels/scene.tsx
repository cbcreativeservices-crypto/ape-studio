/**
 * Lesson 4 drawing — HOW IT LOOKS: the six task panels and the tool tray
 * (Skia, static) with their words over them and the KEY in the same frame.
 * Art pass 2026-12-01 (the Kick Drum standard): printed task cards with a
 * header band and a recessed tick box; PPE chips as printed tags; the
 * exclusion zone with its corner cones; a foam-lined tool tray holding a
 * real flush cutter (steel head, pivot screw, return spring, dipped grips),
 * a utility knife (two-part body, screw, grip inserts, slider, blade) and
 * the cracked cutter with its DEFECTIVE tag tied on. Objects and words only:
 * no person. No motion, no sound.
 *
 * Built ONCE (owner answer F2, 2026-12-15; the Lesson 1 technique, code audit
 * S-C-006): the drawing never changes, yet a tap on any card choice or quick
 * check re-rendered the page and rebuilt all of it. Now the figure is
 * memoised (its props are the lesson's own constants and one short string, so
 * a tap reaches it only when a panel's card has just been answered right) and
 * the scene under the answers is one element made once.
 *
 * THE ANSWERS (owner answer R7, 2026-12-20): a panel's tick, controls line and
 * PPE chips are drawn only once its card is answered right.
 */
import { memo, useCallback, useMemo } from 'react';
import { Circle, Group, Line, LinearGradient, Path, RadialGradient, Rect, RoundedRect, vec } from '@shopify/react-native-skia';
import { FigLabels, FigureCanvas } from '../../../grounding/pages/DecisionCards';
import { FigWords } from '../figureWords';
import { Body, Card, Recess, Screw, mkP } from '../../../grounding/art/sharedB/finish';
import { SA_INK, type Box } from '../sharedA/ink';
import { Block } from '../sharedA/parts';
import { BOX, DEFECT_TAG, KEY_SWATCHES, KNIFE, PANELS, PPE, TOOLS, TRAY, chipBox, cutterPaths, figureLabels, panelBox, panelWords, zoneBox, type PanelsRight } from './geometry';

/** A flush cutter from above: the steel head and jaws, the pivot screw, the
 *  bare steel shanks, the return spring and the two dipped grips. A cracked
 *  one has faded grips and the crack drawn through the right grip. */
function Cutter({ o, cracked = false }: { o: { x: number; y: number }; cracked?: boolean }) {
  const p = cutterPaths(o);
  const cx = o.x + 36;
  const grip = cracked ? ['#a8776e', '#8a5a52', '#5e3a34'] : ['#f0705e', '#c94a3a', '#8e2a1e'];
  // the grips start below the shanks (t = 0.3 of the way down the handle line)
  const along = (side: -1 | 1, t: number) => ({ x: cx + side * (4 + 14 * t), y: o.y + 16 + 36 * t });
  const gripPath = (side: -1 | 1) => {
    const a = along(side, 0.3);
    const b = along(side, 1);
    return `M${a.x} ${a.y} L${b.x} ${b.y}`;
  };
  const shank = (side: -1 | 1) => {
    const a = along(side, 0);
    const b = along(side, 0.32);
    return `M${a.x} ${a.y} L${b.x} ${b.y}`;
  };
  return (
    <Group>
      {/* the soft shadow the tool casts on the foam */}
      <Group transform={[{ translateX: 1.2 }, { translateY: 2 }]}>
        <Path path={mkP(`${p.left} ${p.right}`)} style="stroke" strokeWidth={7} strokeCap="round" color="rgba(0,0,0,0.5)" />
      </Group>
      {/* the steel shanks */}
      {([-1, 1] as const).map((s) => (
        <Group key={s}>
          <Path path={mkP(shank(s))} style="stroke" strokeWidth={4} strokeCap="round" color="#2a2c31" />
          <Path path={mkP(shank(s))} style="stroke" strokeWidth={3} strokeCap="round" color="#9aa0aa" />
        </Group>
      ))}
      {/* the return spring between the shanks */}
      <Path path={mkP(`M${cx - 6} ${o.y + 24} Q${cx - 2} ${o.y + 20} ${cx} ${o.y + 25} Q${cx + 2} ${o.y + 30} ${cx + 6} ${o.y + 24}`)} style="stroke" strokeWidth={0.8} color="#d7dbe2" />
      {/* the dipped grips */}
      {([-1, 1] as const).map((s) => (
        <Group key={`g${s}`}>
          <Path path={mkP(gripPath(s))} style="stroke" strokeWidth={6.6} strokeCap="round" color="#1b0805" />
          <Path path={mkP(gripPath(s))} style="stroke" strokeWidth={5.6} strokeCap="round" color={grip[1]} />
          <Group transform={[{ translateX: -0.9 }, { translateY: -0.5 }]}>
            <Path path={mkP(gripPath(s))} style="stroke" strokeWidth={1.4} strokeCap="round" color={grip[0]} opacity={0.8} />
          </Group>
        </Group>
      ))}
      {/* the head: two jaws meeting at the cutting edge, the pivot screw */}
      <Path path={mkP(p.jaw)}>
        <LinearGradient start={vec(cx - 6, o.y)} end={vec(cx + 6, o.y + 16)} colors={['#eef1f6', '#a9aeb7', '#5d626b']} />
      </Path>
      <Path path={mkP(p.jaw)} style="stroke" strokeWidth={0.6} color="#1b1c20" />
      <Line p1={vec(cx, o.y + 2.4)} p2={vec(cx, o.y + 9)} color="#1b1c20" strokeWidth={0.6} />
      <Screw x={cx} y={o.y + 12} r={2} />
      {cracked ? (
        <Group>
          <Path path={mkP(p.crack)} style="stroke" strokeWidth={2.4} strokeJoin="round" color="#1b0805" />
          <Path path={mkP(p.crack)} style="stroke" strokeWidth={1.2} strokeJoin="round" color={SA_INK.stop} />
        </Group>
      ) : null}
    </Group>
  );
}

/** A utility knife from above: a two-part painted body with its screw, the
 *  rubber grip inserts, the slider, the nose and the exposed blade with its
 *  bevel. */
function Knife() {
  const b = KNIFE.body;
  return (
    <Group>
      <Group transform={[{ translateX: 1.2 }, { translateY: 2 }]}>
        <RoundedRect x={b.x} y={b.y} width={b.w + 14} height={b.h} r={4} color="rgba(0,0,0,0.5)" />
      </Group>
      <Path path={mkP(KNIFE.blade)}>
        <LinearGradient start={vec(b.x + b.w, b.y)} end={vec(b.x + b.w + 16, b.y + b.h)} colors={['#f4f6fa', '#b6bbc4', '#7c818b']} />
      </Path>
      <Path path={mkP(KNIFE.blade)} style="stroke" strokeWidth={0.5} color="#2a2c31" />
      <Line p1={vec(b.x + b.w, b.y + b.h / 2 + 1.5)} p2={vec(b.x + b.w + 13, b.y + b.h / 2 + 0.3)} color="rgba(255,255,255,0.7)" strokeWidth={0.4} />
      <Body x={b.x} y={b.y} w={b.w} h={b.h} r={4} ramp={['#f3be78', '#e0a35c', '#b97a2e', '#8a5718']} outline="#3a2408" />
      {/* the nose (metal) and the seam between the two halves */}
      <RoundedRect x={b.x + b.w - 7} y={b.y + 1.5} width={7} height={b.h - 3} r={1.5} color="#8d929c" />
      <Line p1={vec(b.x + 3, b.y + b.h / 2)} p2={vec(b.x + b.w - 7, b.y + b.h / 2)} color="rgba(58,36,8,0.6)" strokeWidth={0.5} />
      {/* the rubber grip inserts */}
      {[0, 1, 2, 3].map((i) => (
        <RoundedRect key={i} x={b.x + 4 + i * 4} y={b.y + 2.2} width={2.2} height={b.h - 4.4} r={1} color="#2c2e34" />
      ))}
      {/* the slider and the body screw */}
      <RoundedRect x={b.x + 24} y={b.y + 3} width={8} height={b.h - 6} r={1.5} color="#2c2e34" />
      {[0, 1, 2].map((i) => (
        <Line key={i} p1={vec(b.x + 25.5 + i * 2.5, b.y + 4)} p2={vec(b.x + 25.5 + i * 2.5, b.y + b.h - 4)} color="#6b6f78" strokeWidth={0.5} />
      ))}
      <Screw x={b.x + 37} y={b.y + b.h / 2} r={1.6} />
    </Group>
  );
}

/** Small traffic cones (from above) at the zone's four corners. */
function Cones({ b }: { b: Box }) {
  const pts = [
    [b.x, b.y],
    [b.x + b.w, b.y],
    [b.x, b.y + b.h],
    [b.x + b.w, b.y + b.h],
  ];
  return (
    <Group>
      {pts.map(([x, y]) => (
        <Group key={`${x}-${y}`}>
          <Rect x={x - 3.2 + 0.6} y={y - 3.2 + 1} width={6.4} height={6.4} color="rgba(0,0,0,0.5)" />
          <Rect x={x - 3.2} y={y - 3.2} width={6.4} height={6.4} color="#c4401f" />
          <Circle cx={x} cy={y} r={2.6}>
            <RadialGradient c={vec(x - 0.8, y - 0.8)} r={3.4} colors={['#ffb08a', '#ff6a3a', '#b8361a']} />
          </Circle>
          <Circle cx={x} cy={y} r={1.6} style="stroke" strokeWidth={0.7} color="#f4f4f4" />
          <Circle cx={x} cy={y} r={0.6} color="#3a1206" />
        </Group>
      ))}
    </Group>
  );
}

function Drawing() {
  return (
    <Group>
      {PANELS.map((p, i) => {
        const b = panelBox(i);
        return (
          <Group key={p.cardId}>
            <Card x={b.x} y={b.y} w={b.w} h={b.h} r={6} fill="#0f1116" edge="#2c2f37" width={1} head={18} />
            {/* task controls first: the tick box (its tick comes with the answer) */}
            <Recess x={b.x + 8} y={b.y + 23} w={11} h={11} r={2} fill="#14161b" />
            <RoundedRect x={b.x + 8} y={b.y + 23} width={11} height={11} r={2} style="stroke" strokeWidth={1.2} color={SA_INK.title} />
            {p.zone ? (
              <Group>
                <Block b={zoneBox(b)} fill={SA_INK.stopFill} stroke={SA_INK.stop} r={2} sw={1.4} dash />
                <Cones b={zoneBox(b)} />
              </Group>
            ) : null}
          </Group>
        );
      })}
      {/* the tool tray: a foam-lined drawer */}
      <Body x={TRAY.x} y={TRAY.y} w={TRAY.w} h={TRAY.h} r={6} ramp={['#2c2f36', '#1f2126', '#17181c', '#111215']} />
      <Recess x={TRAY.x + 6} y={TRAY.y + 18} w={TRAY.w - 12} h={TRAY.h - 24} r={4} fill="#16171b" />
      {/* the foam's cut-outs, one per tool */}
      {[TOOLS.flush, TOOLS.cracked].map((o) => (
        <RoundedRect key={o.x} x={o.x + 12} y={o.y - 1} width={48} height={57} r={10} color="#0c0d10" />
      ))}
      <RoundedRect x={KNIFE.body.x - 3} y={KNIFE.body.y - 3} width={KNIFE.body.w + 22} height={KNIFE.body.h + 6} r={6} color="#0c0d10" />
      <Cutter o={TOOLS.flush} />
      <Knife />
      <Cutter o={TOOLS.cracked} cracked />
      {/* the DEFECTIVE tag, tied to the cracked grip by its string */}
      {/* the tag's eyelet tab sits at its left end, clear of the word */}
      <RoundedRect x={DEFECT_TAG.x - 6} y={DEFECT_TAG.y + DEFECT_TAG.h / 2 - 4} width={9} height={8} r={2.5} color="#8a221b" />
      <RoundedRect x={DEFECT_TAG.x - 6} y={DEFECT_TAG.y + DEFECT_TAG.h / 2 - 4} width={9} height={8} r={2.5} style="stroke" strokeWidth={0.6} color={SA_INK.stop} />
      <Body x={DEFECT_TAG.x} y={DEFECT_TAG.y} w={DEFECT_TAG.w} h={DEFECT_TAG.h} r={3} ramp={['#a8302a', '#8a221b', '#6e1912', '#541009']} outline={SA_INK.stop} />
      <Circle cx={DEFECT_TAG.x - 2.6} cy={DEFECT_TAG.y + DEFECT_TAG.h / 2} r={2} color="#d7dbe2" />
      <Circle cx={DEFECT_TAG.x - 2.6} cy={DEFECT_TAG.y + DEFECT_TAG.h / 2} r={0.9} color="#2a0b07" />
      <Path path={mkP(`M${DEFECT_TAG.x - 2.6} ${DEFECT_TAG.y + DEFECT_TAG.h / 2} C${DEFECT_TAG.x - 8} ${DEFECT_TAG.y + 16} ${TOOLS.cracked.x + 50} ${TOOLS.cracked.y + 30} ${TOOLS.cracked.x + 46} ${TOOLS.cracked.y + 36}`)} style="stroke" strokeWidth={0.7} color="#e9e2d0" />
    </Group>
  );
}

/** The answered panels: the tick, then the PPE chips (printed tags in each item's color). */
function Answered({ right }: { right: PanelsRight }) {
  return (
    <Group>
      {PANELS.map((p, i) => {
        if (right[i] !== '1') return null;
        const b = panelBox(i);
        return (
          <Group key={p.cardId}>
            <Path path={`M${b.x + 10} ${b.y + 28.5} L${b.x + 12.6} ${b.y + 31.4} L${b.x + 17} ${b.y + 25.6}`} style="stroke" strokeWidth={1.7} strokeCap="round" strokeJoin="round" color={SA_INK.title} />
            {p.ppe.map((id, j) => {
              const c = chipBox(b, j);
              return <Card key={id} x={c.x} y={c.y} w={c.w} h={c.h} r={4} fill="#121419" edge={PPE[id].color} width={1.2} />;
            })}
          </Group>
        );
      })}
    </Group>
  );
}

/** The static scene, made once and handed to every draw (React skips an
 *  element it has already rendered). */
const DRAWING = <Drawing />;

export const PpePanelsFigure = memo(function PpePanelsFigure({ keyItems, a11yLabel, right }: { keyItems: readonly string[]; a11yLabel: string; right: PanelsRight }) {
  const labels = useMemo(() => figureLabels(right), [right]);
  const drawScene = useCallback(
    () => (
      <Group>
        {DRAWING}
        <Answered right={right} />
      </Group>
    ),
    [right],
  );
  return (
    <FigureCanvas
      box={BOX}
      figureAnchor="sa.04.panels"
      keyAnchor="sa.04.key"
      keyItems={keyItems}
      swatches={KEY_SWATCHES}
      a11yLabel={`${a11yLabel}${panelWords(right)}`}
      draw={drawScene}
      overlay={(k) => (
        <FigWords>
          <FigLabels labels={labels} k={k} />
        </FigWords>
      )}
    />
  );
});
