/**
 * Lesson 12 drawing, HOW IT LOOKS: the site plan with shelter / not-a-shelter
 * outlines, the fictional weather panel and the day's timeline. Static: the
 * wind bar, the thunder clock, the sky and the lit tick follow the OPEN card
 * only (the learner moves the day with EARLIER / LATER or the list). Nothing
 * is timed, nothing blinks, no sound.
 *
 * Art pass 2026-12-02 (the Kick Drum standard, charter §12): the site is
 * mown grass with a gravel service road; the stage is a deck under a roof
 * grid on four towers with ballast; the power distribution box sits on a
 * ribbed rubber mat with its feeder and outgoing cables; the mix tent and the
 * crew canopy are fabric roofs with seams, legs and weights; the shelter
 * building is a roof plan with parapet, roof unit and doors; the hard-top lot
 * has striped stalls and vehicles. The weather panel has a calm sky band
 * whose clouds gather when the wind is over the plan threshold (no lightning
 * is drawn), a recessed wind gauge with its threshold pointer, and a thunder
 * clock with a 30-minute dial. Plan view stays readable: the outlines that
 * answer the shelter question sit on top in the KEY's colors.
 */
import { BlurMask, Circle, Group, Line, LinearGradient, Oval, Path, RadialGradient, Rect, RoundedRect, vec } from '@shopify/react-native-skia';
import { Body, JACKET, Jacket, MAT, Recess } from '../../../grounding/art/sharedB/finish';
import { INK } from '../../../grounding/art/figureKey/types';
import type { DecisionCard } from '../../labTypes';
import { StageDeck } from '../sharedA/objects';
import { BFigure, Panel, StopMark } from '../b_common/BFigure';
import { Tube } from '../b_common/kit';
import {
  BOX, CLOCK, KEY_SWATCHES, LABELS, LINE, MARK_CLOCK, MARK_SHELTER, MARK_WEATHER, NOT_SHELTER, PLACES, SHELTER_GREEN, SITE, TICK, WIND, WIND_RED, WX, stepLabels, stepWords, tickX, weatherAt, windFill,
} from './geometry';

type Place = (typeof PLACES)[number];
const at = (id: Place['id']) => PLACES.find((p) => p.id === id)!;
const f2 = (n: number) => n.toFixed(2);

function clockArc(minutes: number) {
  const f = Math.min(1, minutes / 30);
  if (f <= 0) return '';
  const { cx, cy } = CLOCK;
  const r = CLOCK.r - 3;
  const a0 = -Math.PI / 2;
  const a1 = a0 + f * Math.PI * 2 - (f >= 1 ? 0.0001 : 0);
  const large = f > 0.5 ? 1 : 0;
  const p = (a: number) => `${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`;
  return `M${p(a0)} A${r} ${r} 0 ${large} 1 ${p(a1)}`;
}

/** The ground: mown grass in stripes, a faint blade texture, a gravel road. */
function Ground() {
  const { x, y, w, h } = SITE;
  let stripes = '';
  for (let i = 0; i < 8; i++) stripes += `M${x + 4} ${f2(y + 20 + i * 20)} h${w - 8} v10 h${-(w - 8)} Z `;
  let blades = '';
  for (let i = 0; i < 160; i++) {
    const bx = x + 6 + ((i * 37) % (w - 12));
    const by = y + 18 + ((i * 53) % (h - 24));
    blades += `M${f2(bx)} ${f2(by)} l0.6 -1.6 `;
  }
  return (
    <Group clip={{ x: x + 2, y: y + 2, width: w - 4, height: h - 4 }}>
      <Rect x={x} y={y} width={w} height={h}>
        <LinearGradient start={vec(x, y)} end={vec(x + w * 0.4, y + h)} colors={['#1a2418', '#141d13', '#10170f']} />
      </Rect>
      <Path path={stripes} color="rgba(255,255,255,0.018)" />
      <Path path={blades} style="stroke" strokeWidth={0.35} color="rgba(150,200,130,0.12)" />
      {/* the gravel service road from the lot past the stage */}
      <Path path={`M${x + w} 106 L150 106 Q140 106 140 96 L140 60`} style="stroke" strokeWidth={9} color="#2a2924" />
      <Path path={`M${x + w} 106 L150 106 Q140 106 140 96 L140 60`} style="stroke" strokeWidth={9} color="rgba(255,240,210,0.05)">
        <BlurMask blur={1} style="normal" />
      </Path>
    </Group>
  );
}

/** The stage in plan: the deck under a roof grid on four towers with ballast. */
function Stage({ p }: { p: Place }) {
  const towers = [
    [p.x + 2, p.y + 2],
    [p.x + p.w - 8, p.y + 2],
    [p.x + 2, p.y + p.h - 8],
    [p.x + p.w - 8, p.y + p.h - 8],
  ];
  let grid = '';
  for (let gx = p.x + 18; gx < p.x + p.w - 6; gx += 18) grid += `M${f2(gx)} ${p.y + 5} L${f2(gx)} ${p.y + p.h - 5} `;
  grid += `M${p.x + 5} ${f2(p.y + p.h / 2)} L${p.x + p.w - 5} ${f2(p.y + p.h / 2)} `;
  return (
    <Group>
      <StageDeck b={{ x: p.x + 3, y: p.y + 3, w: p.w - 6, h: p.h - 6 }} seam={22} />
      {/* the roof: a translucent membrane over the deck, its grid beams */}
      <RoundedRect x={p.x + 1} y={p.y + 1} width={p.w - 2} height={p.h - 2} r={3} color="rgba(190,196,210,0.07)" />
      <Path path={grid} style="stroke" strokeWidth={0.9} color="rgba(182,187,196,0.55)" />
      <Path path={`M${p.x + 5} ${p.y + 5} h${p.w - 10} v${p.h - 10} h${-(p.w - 10)} Z`} style="stroke" strokeWidth={1.2} color="rgba(182,187,196,0.7)" />
      {towers.map(([tx, ty]) => (
        <Group key={`${tx}-${ty}`}>
          <Body x={tx} y={ty} w={6} h={6} r={0.6} ramp={MAT.alu} />
          <Path path={`M${tx} ${ty} L${tx + 6} ${ty + 6} M${tx + 6} ${ty} L${tx} ${ty + 6}`} style="stroke" strokeWidth={0.4} color="rgba(0,0,0,0.5)" />
        </Group>
      ))}
      {/* ballast blocks outside the two upstage towers */}
      {[p.x - 6, p.x + p.w + 1].map((bx) => (
        <Body key={bx} x={bx} y={p.y + 1} w={5} h={8} r={0.6} ramp={['#6b6b66', '#55554f', '#45453f', '#35352f']} />
      ))}
    </Group>
  );
}

/** A fabric canopy in plan: the roof panels and their seams, a leg and a
 *  weight at each corner. `peak`: a pyramid roof (seams to the center). */
function Canopy({ p, peak, tint }: { p: Place; peak: boolean; tint: readonly string[] }) {
  const cx = p.x + p.w / 2;
  const cy = p.y + p.h / 2;
  const seams = peak
    ? `M${p.x + 2} ${p.y + 2} L${cx} ${cy} L${p.x + p.w - 2} ${p.y + 2} M${p.x + 2} ${p.y + p.h - 2} L${cx} ${cy} L${p.x + p.w - 2} ${p.y + p.h - 2}`
    : `M${p.x + p.w / 3} ${p.y + 2} L${p.x + p.w / 3} ${p.y + p.h - 2} M${p.x + (2 * p.w) / 3} ${p.y + 2} L${p.x + (2 * p.w) / 3} ${p.y + p.h - 2} M${p.x + 2} ${cy} L${p.x + p.w - 2} ${cy}`;
  return (
    <Group>
      <Body x={p.x + 1} y={p.y + 1} w={p.w - 2} h={p.h - 2} r={2} ramp={tint} outline="#0b0c0f" />
      <Path path={seams} style="stroke" strokeWidth={0.6} color="rgba(255,255,255,0.18)" />
      {[
        [p.x + 2.5, p.y + 2.5],
        [p.x + p.w - 2.5, p.y + 2.5],
        [p.x + 2.5, p.y + p.h - 2.5],
        [p.x + p.w - 2.5, p.y + p.h - 2.5],
      ].map(([x, y]) => (
        <Group key={`${x}-${y}`}>
          <Circle cx={x} cy={y} r={1.6} color="#c9ccd2" />
          <Circle cx={x + (x < cx ? -3.2 : 3.2)} cy={y + (y < cy ? -2.8 : 2.8)} r={1.6} color="#55554f" />
        </Group>
      ))}
    </Group>
  );
}

/** The power distribution box on its ribbed rubber mat, with the feeder in
 *  and a cable out toward the stage. */
function Power({ p }: { p: Place }) {
  let ribs = '';
  for (let x = p.x + 2; x < p.x + p.w - 1; x += 1.8) ribs += `M${f2(x)} ${p.y + 1.5} L${f2(x)} ${p.y + p.h - 1.5} `;
  return (
    <Group>
      <Jacket d={`M${p.x + p.w / 2} ${p.y + p.h} Q${p.x + p.w / 2} 104 ${p.x + 4} 112`} w={2.4} ink={JACKET.black} />
      <Jacket d={`M${p.x + p.w} ${p.y + 6} Q70 60 ${at('stage').x} ${at('stage').y + 26}`} w={2} ink={JACKET.orange} />
      <Body x={p.x} y={p.y} w={p.w} h={p.h} r={1.6} ramp={['#2a2b2e', '#1e1f22', '#161719', '#101113']} />
      <Path path={ribs} style="stroke" strokeWidth={0.5} color="rgba(255,255,255,0.06)" />
      <Body x={p.x + 7} y={p.y + 4} w={p.w - 14} h={p.h - 8} r={1} ramp={MAT.steel} />
      {[0, 1, 2].map((i) => (
        <Circle key={i} cx={p.x + 12 + i * 5} cy={p.y + p.h / 2} r={1.3} color="#e27a22" />
      ))}
    </Group>
  );
}

/** The shelter building's roof plan: parapet, roof membrane, the roof unit,
 *  two doors on the path side. */
function Building({ p }: { p: Place }) {
  return (
    <Group>
      <Body x={p.x} y={p.y} w={p.w} h={p.h} r={1} ramp={['#5a5e66', '#474b53', '#3a3d44', '#2c2e34']} />
      <Rect x={p.x + 3} y={p.y + 3} width={p.w - 6} height={p.h - 6}>
        <LinearGradient start={vec(p.x, p.y)} end={vec(p.x + p.w, p.y + p.h)} colors={['#3a3d44', '#2c2e34']} />
      </Rect>
      <Rect x={p.x + 3} y={p.y + 3} width={p.w - 6} height={p.h - 6} style="stroke" strokeWidth={0.5} color="rgba(0,0,0,0.6)" />
      <Body x={p.x + p.w - 18} y={p.y + p.h - 16} w={12} h={9} r={0.8} ramp={MAT.steel} />
      <Circle cx={p.x + p.w - 12} cy={p.y + p.h - 11.5} r={3} style="stroke" strokeWidth={0.5} color="#9aa0aa" />
      {[p.x + 14, p.x + 36].map((dx) => (
        <Rect key={dx} x={dx} y={p.y - 1} width={8} height={2.4} color="#c9ccd2" />
      ))}
    </Group>
  );
}

/** The hard-top lot: striped stalls and three vehicles seen from above. */
function Lot({ p }: { p: Place }) {
  const stall = p.w / 3;
  return (
    <Group>
      <Rect x={p.x} y={p.y} width={p.w} height={p.h}>
        <LinearGradient start={vec(p.x, p.y)} end={vec(p.x, p.y + p.h)} colors={['#26282d', '#1d1f23']} />
      </Rect>
      {[1, 2].map((i) => (
        <Line key={i} p1={vec(p.x + i * stall, p.y + 4)} p2={vec(p.x + i * stall, p.y + p.h - 18)} color="rgba(240,240,236,0.55)" strokeWidth={0.7} />
      ))}
      {[0, 1, 2].map((i) => {
        const vx = p.x + i * stall + 4;
        const ramp = i === 1 ? ['#c9ccd3', '#a3a7b0', '#8a8f99', '#6c7079'] : ['#5a6070', '#454a56', '#353943', '#2a2d35'];
        return (
          <Group key={i}>
            <Body x={vx} y={p.y + 6} w={stall - 8} h={26} r={3} ramp={ramp} />
            <RoundedRect x={vx + 2} y={p.y + 10} width={stall - 12} height={5} r={1.5} color="#0e1a26" />
            <RoundedRect x={vx + 2} y={p.y + 25} width={stall - 12} height={3.5} r={1.2} color="#0e1a26" />
          </Group>
        );
      })}
    </Group>
  );
}

/** The sky band: calm clouds; heavier, lower clouds when the wind is over. */
function Sky({ over }: { over: boolean }) {
  const x = WX.x + 3;
  const y = WX.y + 16;
  const w = WX.w - 6;
  const h = 38;
  const clouds = over
    ? [
        [x + 18, y + 10, 34, 12, 0.55],
        [x + 62, y + 8, 46, 14, 0.6],
        [x + 104, y + 12, 36, 12, 0.55],
        [x + 40, y + 22, 52, 12, 0.45],
        [x + 92, y + 26, 44, 10, 0.4],
      ]
    : [
        [x + 30, y + 10, 26, 7, 0.22],
        [x + 92, y + 16, 32, 8, 0.2],
      ];
  return (
    <Group clip={{ x, y, width: w, height: h }}>
      <Rect x={x} y={y} width={w} height={h}>
        <LinearGradient start={vec(x, y)} end={vec(x, y + h)} colors={over ? ['#151a22', '#1b2029'] : ['#0f1a2a', '#16233a']} />
      </Rect>
      {clouds.map(([cx, cy, cw, ch, a]) => (
        <Oval key={`${cx}-${cy}`} x={cx - cw / 2} y={cy - ch / 2} width={cw} height={ch} color={over ? `rgba(80,86,98,${a})` : `rgba(170,184,204,${a})`}>
          <BlurMask blur={3} style="normal" />
        </Oval>
      ))}
      <Line p1={vec(x, y + h - 0.5)} p2={vec(x + w, y + h - 0.5)} color="rgba(0,0,0,0.6)" strokeWidth={1} />
    </Group>
  );
}

function Drawing({ cards, openIdx, thunderAgainRight }: { cards: readonly DecisionCard[]; openIdx: number; thunderAgainRight: boolean }) {
  const w = weatherAt(openIdx >= 0 ? cards[openIdx]?.id : undefined, thunderAgainRight);
  const arc = w.minutes !== null ? clockArc(w.minutes) : '';
  const tx = WIND.x + WIND.w * WIND.threshold;
  let ticks = '';
  for (let i = 1; i < 10; i++) ticks += `M${f2(WIND.x + (WIND.w * i) / 10)} ${WIND.y + WIND.h + 1} l0 2 `;
  let dial = '';
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 3;
    dial += `M${f2(CLOCK.cx + (CLOCK.r - 1.5) * Math.cos(a))} ${f2(CLOCK.cy + (CLOCK.r - 1.5) * Math.sin(a))} L${f2(CLOCK.cx + (CLOCK.r - 5.5) * Math.cos(a))} ${f2(CLOCK.cy + (CLOCK.r - 5.5) * Math.sin(a))} `;
  }
  return (
    <Group>
      {/* the site plan */}
      <Panel {...SITE} r={8} fill="#0c0f0c" />
      <Ground />
      <Stage p={at('stage')} />
      <Power p={at('power')} />
      <Canopy p={at('mix')} peak tint={['#d8d6cc', '#b9b7ad', '#9a988f', '#7e7c74']} />
      <Canopy p={at('crew')} peak={false} tint={['#5a7a96', '#466580', '#38526a', '#2a3e52']} />
      <Building p={at('building')} />
      <Lot p={at('lot')} />
      {/* the shelter question, in the KEY's colors, on top of the plan; each
          label sits on a dark plate so it reads over the roof detail */}
      {PLACES.map((p) =>
        p.shelter === true ? (
          <Group key={p.id}>
            <RoundedRect x={p.x} y={p.y} width={p.w} height={p.h} r={4} color="rgba(15,36,22,0.55)" />
            <Panel x={p.x} y={p.y} w={p.w} h={p.h} r={4} fill="none" stroke={SHELTER_GREEN} sw={1.8} />
          </Group>
        ) : p.shelter === false ? (
          <Group key={p.id}>
            <RoundedRect x={p.x} y={p.y} width={p.w} height={p.h} r={4} color="rgba(26,19,8,0.35)" />
            <Panel x={p.x} y={p.y} w={p.w} h={p.h} r={4} fill="none" stroke={NOT_SHELTER} sw={1.4} dash />
          </Group>
        ) : (
          <Panel key={p.id} x={p.x} y={p.y} w={p.w} h={p.h} r={3} fill="none" stroke="#6a6e78" sw={1.2} />
        ),
      )}

      {/* the weather panel: the sky, the wind gauge, the thunder clock */}
      <Panel {...WX} r={8} />
      <Sky over={w.windOver} />
      <Recess x={WIND.x} y={WIND.y} w={WIND.w} h={WIND.h} r={4} fill="#121318" />
      <RoundedRect x={WIND.x + 0.8} y={WIND.y + 0.8} width={(WIND.w - 1.6) * windFill(w.windOver)} height={WIND.h - 1.6} r={3.4}>
        <LinearGradient start={vec(0, WIND.y)} end={vec(0, WIND.y + WIND.h)} colors={w.windOver ? ['#ff9a8e', WIND_RED, '#b8352a'] : ['#a9cbff', '#6fa8ff', '#3a6fc0']} />
      </RoundedRect>
      <Path path={ticks} style="stroke" strokeWidth={0.5} color={INK.muted} />
      <Line p1={vec(tx, WIND.y - 4)} p2={vec(tx, WIND.y + WIND.h + 4)} color={INK.text} strokeWidth={2} />
      <Path path={`M${f2(tx - 3)} ${WIND.y - 6.5} L${f2(tx + 3)} ${WIND.y - 6.5} L${f2(tx)} ${WIND.y - 3} Z`} color={INK.text} />

      <Circle cx={CLOCK.cx + 0.8} cy={CLOCK.cy + 1.6} r={CLOCK.r + 1} color="rgba(0,0,0,0.55)">
        <BlurMask blur={2.5} style="normal" />
      </Circle>
      <Circle cx={CLOCK.cx} cy={CLOCK.cy} r={CLOCK.r}>
        <LinearGradient start={vec(CLOCK.cx - CLOCK.r, CLOCK.cy - CLOCK.r)} end={vec(CLOCK.cx + CLOCK.r, CLOCK.cy + CLOCK.r)} colors={['#6b707a', '#3b3f47', '#1b1c20']} />
      </Circle>
      <Circle cx={CLOCK.cx} cy={CLOCK.cy} r={CLOCK.r - 1.6}>
        <RadialGradient c={vec(CLOCK.cx - 6, CLOCK.cy - 8)} r={CLOCK.r * 1.3} colors={['#1d2026', '#121318', '#0b0c0f']} />
      </Circle>
      <Path path={dial} style="stroke" strokeWidth={1} strokeCap="round" color="#6a6e78" />
      {arc ? <Path path={arc} style="stroke" strokeWidth={3} strokeCap="round" color={(w.minutes ?? 0) >= 30 ? SHELTER_GREEN : INK.title} /> : null}
      <Circle cx={CLOCK.cx} cy={CLOCK.cy} r={CLOCK.r - 1.6} style="stroke" strokeWidth={0.5} color="rgba(0,0,0,0.8)" />

      {/* the day's timeline: a rail with a shaded marker per card */}
      <Panel {...LINE} r={8} />
      <Tube d={`M${TICK.x0} ${TICK.y} L${TICK.x1} ${TICK.y}`} w={2} base="#6a6e78" />
      {cards.map((c, i) => {
        const x = tickX(i, cards.length);
        const on = i === openIdx;
        const r = on ? 6 : 4;
        return (
          <Group key={c.id}>
            {c.critical ? <StopMark cx={x} cy={TICK.y - 16} r={6.5} /> : null}
            <Circle cx={x + 0.4} cy={TICK.y + 0.9} r={r + 0.4} color="rgba(0,0,0,0.5)" />
            <Circle cx={x} cy={TICK.y} r={r}>
              <RadialGradient c={vec(x - r * 0.35, TICK.y - r * 0.4)} r={r * 1.6} colors={on ? ['#ffe29a', INK.title, '#a87a1a'] : ['#2a2d35', '#14161b', '#0b0c0f']} />
            </Circle>
            <Circle cx={x} cy={TICK.y} r={r} style="stroke" strokeWidth={1.4} color={INK.title} />
          </Group>
        );
      })}
    </Group>
  );
}

export function FestivalFigure({
  keyItems,
  a11yLabel,
  cards,
  openId,
  thunderAgainRight = true,
}: {
  keyItems: readonly string[];
  a11yLabel: string;
  cards: readonly DecisionCard[];
  openId?: string;
  /** Whether the "Thunder again" card is answered right. Until it is, that
   *  step's clock reads 20 MIN (what the card says), then BACK TO 0. Left out,
   *  the step reads BACK TO 0 as before. */
  thunderAgainRight?: boolean;
}) {
  const openIdx = openId ? cards.findIndex((c) => c.id === openId) : -1;
  const titles = cards.map((c) => c.title);
  return (
    <BFigure
      num={12}
      box={BOX}
      figureAnchor="sa.12.site"
      keyAnchor="sa.12.key"
      keyItems={keyItems}
      swatches={KEY_SWATCHES}
      a11yLabel={`${a11yLabel}${stepWords(titles, openIdx, openId, thunderAgainRight)}`}
      draw={() => <Drawing cards={cards} openIdx={openIdx} thunderAgainRight={thunderAgainRight} />}
      labels={[...LABELS, ...stepLabels(titles, openIdx, openId, thunderAgainRight)]}
      marks={[
        { id: 'sa.12.weather', ...MARK_WEATHER },
        { id: 'sa.12.thunder_clock', ...MARK_CLOCK },
        { id: 'sa.12.shelter', ...MARK_SHELTER },
      ]}
    />
  );
}
