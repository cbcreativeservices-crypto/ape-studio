/**
 * Lesson 9 drawing — HOW IT LOOKS: the top-down stage plan. Skia draws the
 * stage, the power (feeder, dimmer rack, tray, reel) and every signal lane;
 * the open card's lane is drawn brighter and wider, the others stay visible.
 * The words, the route letters and the touch spots are React Native views
 * over the canvas: tap a route letter (or the DI, the tray, the reel) to open
 * its card — the list under the plan does the same without the drawing.
 * The RISK LABEL box says, in words only, what the routing model gives for
 * the open card once it has been answered.
 */
import { Circle, DashPathEffect, Group, Line, LinearGradient, Path, RadialGradient, Rect, RoundedRect, vec } from '@shopify/react-native-skia';
import { Pressable, Text, View } from 'react-native';
import { fonts } from '../../../../../theme/tokens';
import { fitValue } from '../../../../../theme/legibility';
import { WalkAnchor } from '../../../../../features/lab/walkthrough/WalkAnchor';
import { FigLabels, FigureCanvas, figFont } from '../../pages/DecisionCards';
import { FigWords } from '../figureKey/figWords';
import { spotAnchor } from '../../pages/cardWalk';
import { INK } from '../figureKey/types';
import { Card, CopperCoil, Jacket, JACKET, Knob, Led, Recess, Screw, Shadow, mkP } from '../sharedB/finish';
import { AMP_RACK, BADGE_R, BALANCED, BOX, DI, FEEDER, FEEDER_W, GUITAR, KEY_SWATCHES, LABELS, MIC, MIXER, RACK, REEL, RISK_BOX, ROUTES, ROUTE_D_BADGE, SPOTS, STAGE, TRAY, UNBALANCED, riskLabelFit, routeInk } from './geometry';

export type PlanRisk = { title: string; word: string; color: string } | null;

/** A signal lane: a dark rim, its ink, a fine sheen (a cable seen from above). */
function Lane({ d, w, ink, opacity = 1 }: { d: string; w: number; ink: string; opacity?: number }) {
  const p = mkP(d);
  return (
    <Group opacity={opacity}>
      <Path path={p} style="stroke" strokeWidth={w + 1.2} strokeJoin="round" strokeCap="round" color="#050506" />
      <Path path={p} style="stroke" strokeWidth={w} strokeJoin="round" strokeCap="round" color={ink} />
      <Group transform={[{ translateX: -0.3 }, { translateY: -0.4 }]}>
        <Path path={p} style="stroke" strokeWidth={Math.max(0.4, w * 0.25)} strokeJoin="round" strokeCap="round" color="rgba(255,255,255,0.45)" />
      </Group>
    </Group>
  );
}

/** A ladder cable tray seen from above: two side rails and its rungs. */
function Tray({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  const vertical = h > w;
  const n = Math.floor((vertical ? h : w) / 6);
  return (
    <Group>
      <Rect x={x} y={y} width={w} height={h} color="#1e1912" />
      {Array.from({ length: n }, (_, i) => {
        const t = 3 + i * 6;
        return vertical ? (
          <Line key={i} p1={vec(x + 1, y + t)} p2={vec(x + w - 1, y + t)} color="#8a6a3c" strokeWidth={1} />
        ) : (
          <Line key={i} p1={vec(x + t, y + 1)} p2={vec(x + t, y + h - 1)} color="#8a6a3c" strokeWidth={1} />
        );
      })}
      {vertical ? (
        <Group>
          <Line p1={vec(x + 0.8, y)} p2={vec(x + 0.8, y + h)} color="#e0a35c" strokeWidth={1.6} />
          <Line p1={vec(x + w - 0.8, y)} p2={vec(x + w - 0.8, y + h)} color="#b07a3e" strokeWidth={1.6} />
        </Group>
      ) : (
        <Group>
          <Line p1={vec(x, y + 0.8)} p2={vec(x + w, y + 0.8)} color="#e0a35c" strokeWidth={1.6} />
          <Line p1={vec(x, y + h - 0.8)} p2={vec(x + w, y + h - 0.8)} color="#b07a3e" strokeWidth={1.6} />
        </Group>
      )}
    </Group>
  );
}

function Drawing({ openId }: { openId: string | undefined }) {
  const anyOpen = !!openId && ROUTES.some((r) => r.cardId === openId);
  const g = GUITAR;
  // A solid-body guitar seen from above: lower bout, waist, upper bout, the
  // neck toward the stage back; its output jack at the bottom (where the lead starts).
  const guitar = `M${g.cx} ${g.cy + 9} C${g.cx - 9} ${g.cy + 9} ${g.cx - 8} ${g.cy + 1} ${g.cx - 4.6} ${g.cy - 1} C${g.cx - 6.6} ${g.cy - 4} ${g.cx - 5.6} ${g.cy - 8} ${g.cx - 2} ${g.cy - 8} L${g.cx + 2} ${g.cy - 8} C${g.cx + 5.6} ${g.cy - 8} ${g.cx + 6.6} ${g.cy - 4} ${g.cx + 4.6} ${g.cy - 1} C${g.cx + 8} ${g.cy + 1} ${g.cx + 9} ${g.cy + 9} ${g.cx} ${g.cy + 9} Z`;
  return (
    <Group>
      {/* the stage: a plank deck with a lit front lip */}
      <Shadow x={STAGE.x} y={STAGE.y} w={STAGE.w} h={STAGE.h} r={6} blur={4} dx={1.2} dy={2.6} opacity={0.6} />
      <RoundedRect x={STAGE.x} y={STAGE.y} width={STAGE.w} height={STAGE.h} r={6}>
        <LinearGradient start={vec(STAGE.x, STAGE.y)} end={vec(STAGE.x, STAGE.y + STAGE.h)} colors={['#1c1913', '#15130f', '#110f0c']} />
      </RoundedRect>
      {Array.from({ length: Math.floor(STAGE.h / 10) }, (_, i) => (
        <Line key={i} p1={vec(STAGE.x + 2, STAGE.y + 10 + i * 10)} p2={vec(STAGE.x + STAGE.w - 2, STAGE.y + 10 + i * 10)} color="rgba(0,0,0,0.35)" strokeWidth={0.6} />
      ))}
      <RoundedRect x={STAGE.x + 0.5} y={STAGE.y + 0.5} width={STAGE.w - 1} height={STAGE.h - 1} r={6} style="stroke" strokeWidth={1} color="#3a342a" />
      <Line p1={vec(STAGE.x + 6, STAGE.y + STAGE.h - 1.2)} p2={vec(STAGE.x + STAGE.w - 6, STAGE.y + STAGE.h - 1.2)} color="rgba(255,230,190,0.12)" strokeWidth={0.8} />

      {/* power: feeder, dimmer rack with its transformer, tray, reel */}
      <Jacket d={FEEDER} w={FEEDER_W} ink={JACKET.orange} />
      <Shadow x={RACK.x} y={RACK.y} w={RACK.w} h={RACK.h} r={3} blur={3} dx={1.2} dy={2} />
      <RoundedRect x={RACK.x} y={RACK.y} width={RACK.w} height={RACK.h} r={3}>
        <LinearGradient start={vec(RACK.x, RACK.y)} end={vec(RACK.x + RACK.w, RACK.y + RACK.h)} colors={['#454a53', '#2a2d33', '#1c1e23']} />
      </RoundedRect>
      <RoundedRect x={RACK.x + 0.5} y={RACK.y + 0.5} width={RACK.w - 1} height={RACK.h - 1} r={3} style="stroke" strokeWidth={1} color="#9a9faa" />
      {[RACK.x + 3.5, RACK.x + RACK.w - 3.5].map((x) => (
        <Group key={x}>
          <Screw x={x} y={RACK.y + 4} r={1.3} />
          <Screw x={x} y={RACK.y + RACK.h - 4} r={1.3} />
        </Group>
      ))}
      {/* transformer: two copper windings on one laminated core */}
      <Recess x={RACK.x + 8} y={RACK.y + 33} w={32} h={20} r={1.5} />
      <Rect x={RACK.x + 9} y={RACK.y + 34} width={30} height={18}>
        <LinearGradient start={vec(0, RACK.y + 34)} end={vec(0, RACK.y + 52)} colors={['#4b4f57', '#353840', '#24262b']} />
      </Rect>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <Line key={i} p1={vec(RACK.x + 9, RACK.y + 36 + i * 3)} p2={vec(RACK.x + 39, RACK.y + 36 + i * 3)} color="rgba(0,0,0,0.35)" strokeWidth={0.4} />
      ))}
      <CopperCoil path={mkP(`M${RACK.x + 23} ${RACK.y + 43} A6 6 0 1 1 ${RACK.x + 11} ${RACK.y + 43} A6 6 0 1 1 ${RACK.x + 23} ${RACK.y + 43}`)} w={2} />
      <CopperCoil path={mkP(`M${RACK.x + 37} ${RACK.y + 43} A6 6 0 1 1 ${RACK.x + 25} ${RACK.y + 43} A6 6 0 1 1 ${RACK.x + 37} ${RACK.y + 43}`)} w={2} />
      {TRAY.map((t, i) => (
        <Tray key={i} {...t} />
      ))}
      <Line p1={vec(324, 292)} p2={vec(324, 340)} color="#ff8a1e" strokeWidth={2} />
      <Line p1={vec(232, 338)} p2={vec(322, 338)} color="#ff8a1e" strokeWidth={2} />
      {/* the amp rack from above: its two rack rails, two amplifiers in it */}
      <Shadow x={AMP_RACK.x} y={AMP_RACK.y} w={AMP_RACK.w} h={AMP_RACK.h} r={3} blur={3} dx={1.2} dy={2} />
      <RoundedRect x={AMP_RACK.x} y={AMP_RACK.y} width={AMP_RACK.w} height={AMP_RACK.h} r={3}>
        <LinearGradient start={vec(AMP_RACK.x, AMP_RACK.y)} end={vec(AMP_RACK.x, AMP_RACK.y + AMP_RACK.h)} colors={['#454a53', '#2a2d33', '#1c1e23']} />
      </RoundedRect>
      {[AMP_RACK.x + 3, AMP_RACK.x + AMP_RACK.w - 3].map((x) => (
        <Group key={x}>
          <Rect x={x - 1.4} y={AMP_RACK.y + 2} width={2.8} height={AMP_RACK.h - 4} color="#5d616a" />
          {[0, 1, 2, 3, 4].map((i) => (
            <Circle key={i} cx={x} cy={AMP_RACK.y + 5 + i * 6.5} r={0.6} color="#121316" />
          ))}
        </Group>
      ))}
      <Line p1={vec(AMP_RACK.x + 5, AMP_RACK.y + AMP_RACK.h - 8)} p2={vec(AMP_RACK.x + AMP_RACK.w - 5, AMP_RACK.y + AMP_RACK.h - 8)} color="rgba(0,0,0,0.5)" strokeWidth={0.6} />
      <RoundedRect x={AMP_RACK.x + 0.5} y={AMP_RACK.y + 0.5} width={AMP_RACK.w - 1} height={AMP_RACK.h - 1} r={3} style="stroke" strokeWidth={1} color="#9a9faa" />
      {/* the coiled power reel from above: flange, coiled cable, hub */}
      <Circle cx={REEL.cx + 1} cy={REEL.cy + 1.8} r={REEL.r} color="rgba(0,0,0,0.55)" />
      <Circle cx={REEL.cx} cy={REEL.cy} r={REEL.r}>
        <RadialGradient c={vec(REEL.cx - 4, REEL.cy - 5)} r={REEL.r * 1.4} colors={['#44474f', '#2a2c31', '#17181c']} />
      </Circle>
      {[REEL.r - 2, REEL.r - 5, REEL.r - 8].map((r) => (
        <Group key={r}>
          <Circle cx={REEL.cx} cy={REEL.cy} r={r} style="stroke" strokeWidth={2.4} color="#5a2a06" />
          <Circle cx={REEL.cx} cy={REEL.cy} r={r} style="stroke" strokeWidth={1.8} color="#ff8a1e" />
          <Circle cx={REEL.cx - 0.3} cy={REEL.cy - 0.4} r={r} style="stroke" strokeWidth={0.4} color="rgba(255,220,180,0.6)" />
        </Group>
      ))}
      <Circle cx={REEL.cx} cy={REEL.cy} r={3.4}>
        <RadialGradient c={vec(REEL.cx - 1, REEL.cy - 1)} r={4} colors={['#eef0f3', '#9aa0aa', '#5d616a']} />
      </Circle>
      <Circle cx={REEL.cx} cy={REEL.cy} r={REEL.r} style="stroke" strokeWidth={0.8} color="#08090b" />

      {/* signal: the guitar, its unbalanced lead, the DI and its balanced line */}
      <Group transform={[{ translateX: 1 }, { translateY: 1.6 }]}>
        <Path path={mkP(guitar)} color="rgba(0,0,0,0.55)" />
      </Group>
      <Rect x={g.cx - 1.2} y={g.cy - 17} width={2.4} height={10}>
        <LinearGradient start={vec(g.cx - 1.2, 0)} end={vec(g.cx + 1.2, 0)} colors={['#c9a06a', '#8a6236']} />
      </Rect>
      <RoundedRect x={g.cx - 1.8} y={g.cy - 17} width={3.6} height={3} r={0.8} color="#2a1c10" />
      <Path path={mkP(guitar)}>
        <RadialGradient c={vec(g.cx - 2, g.cy - 2)} r={12} colors={['#b07a48', '#7a4a26', '#4a2a12']} />
      </Path>
      <Path path={mkP(guitar)} style="stroke" strokeWidth={0.6} color="#1d1008" />
      <RoundedRect x={g.cx - 3} y={g.cy + 1} width={6} height={1.6} r={0.4} color="#d7dae0" />
      <RoundedRect x={g.cx - 3} y={g.cy + 4} width={6} height={1.6} r={0.4} color="#d7dae0" />
      <Path path={mkP(UNBALANCED)} style="stroke" strokeWidth={2} color="#c9a6ff">
        <DashPathEffect intervals={[4, 3]} />
      </Path>
      <Shadow x={DI.x} y={DI.y} w={DI.w} h={DI.h} r={2} blur={1.6} dx={0.8} dy={1.4} />
      <RoundedRect x={DI.x} y={DI.y} width={DI.w} height={DI.h} r={2}>
        <LinearGradient start={vec(DI.x, DI.y)} end={vec(DI.x + DI.w, DI.y + DI.h)} colors={['#d2ebff', '#9fd0ff', '#6aa6d8']} />
      </RoundedRect>
      <RoundedRect x={DI.x} y={DI.y} width={DI.w} height={DI.h} r={2} style="stroke" strokeWidth={0.5} color="#1d3a55" />
      <Path path={mkP(BALANCED)} style="stroke" strokeWidth={5.8} strokeJoin="round" color="#050506" />
      <Path path={mkP(BALANCED)} style="stroke" strokeWidth={5} strokeJoin="round" color="#9fd0ff" />
      <Path path={mkP(BALANCED)} style="stroke" strokeWidth={2.2} strokeJoin="round" color="#0a0b0e" />

      {/* the four mic-line routes, each its own lane */}
      {ROUTES.map((r) => {
        const open = r.cardId === openId;
        // each lane in its route's color: A, B and C the mic-line blue, D its own (owner answer A1)
        return <Lane key={r.cardId} d={r.d} w={open ? 4.2 : 2.6} ink={open ? INK.title : routeInk(r.letter)} opacity={anyOpen && !open ? 0.55 : 1} />;
      })}
      {/* the mic from above: a ball grille on its stand's clip */}
      <Circle cx={MIC.cx + 0.8} cy={MIC.cy + 1.2} r={MIC.r} color="rgba(0,0,0,0.6)" />
      <Circle cx={MIC.cx} cy={MIC.cy} r={MIC.r}>
        <RadialGradient c={vec(MIC.cx - 2, MIC.cy - 2)} r={MIC.r * 1.6} colors={['#e9eef5', '#8d9aab', '#3a4658']} />
      </Circle>
      {[-3, 0, 3].map((d) => (
        <Line key={`h${d}`} p1={vec(MIC.cx - Math.sqrt(MIC.r * MIC.r - d * d), MIC.cy + d)} p2={vec(MIC.cx + Math.sqrt(MIC.r * MIC.r - d * d), MIC.cy + d)} color="rgba(20,28,40,0.6)" strokeWidth={0.45} />
      ))}
      {[-3, 0, 3].map((d) => (
        <Line key={`v${d}`} p1={vec(MIC.cx + d, MIC.cy - Math.sqrt(MIC.r * MIC.r - d * d))} p2={vec(MIC.cx + d, MIC.cy + Math.sqrt(MIC.r * MIC.r - d * d))} color="rgba(20,28,40,0.6)" strokeWidth={0.45} />
      ))}
      <Circle cx={MIC.cx} cy={MIC.cy} r={MIC.r} style="stroke" strokeWidth={1.6} color={INK.signal} />
      {ROUTES.map((r) => {
        const open = r.cardId === openId;
        return (
          <Group key={`b${r.letter}`}>
            <Circle cx={r.badge.x + 0.8} cy={r.badge.y + 1.3} r={BADGE_R} color="rgba(0,0,0,0.55)" />
            <Circle cx={r.badge.x} cy={r.badge.y} r={BADGE_R}>
              <RadialGradient c={vec(r.badge.x - 3, r.badge.y - 3)} r={BADGE_R * 1.6} colors={open ? ['#ffe08a', INK.title, '#c9921f'] : r.letter === 'D' ? [...ROUTE_D_BADGE] : ['#1d3350', '#0d1a2b', '#08101c']} />
            </Circle>
            <Circle cx={r.badge.x} cy={r.badge.y} r={BADGE_R} style="stroke" strokeWidth={1.4} color={open ? '#fff2cc' : routeInk(r.letter)} />
          </Group>
        );
      })}

      {/* the mixer from above: channel knobs along the back, faders along the front */}
      <Shadow x={MIXER.x} y={MIXER.y} w={MIXER.w} h={MIXER.h} r={4} blur={3.5} dx={1.4} dy={2.4} opacity={0.6} />
      <RoundedRect x={MIXER.x} y={MIXER.y} width={MIXER.w} height={MIXER.h} r={4}>
        <LinearGradient start={vec(MIXER.x, MIXER.y)} end={vec(MIXER.x, MIXER.y + MIXER.h)} colors={['#454a53', '#2a2d33', '#1c1e23']} />
      </RoundedRect>
      {Array.from({ length: 8 }, (_, i) => {
        const x = MIXER.x + 10 + i * 12.8;
        return (
          <Group key={i}>
            <Knob x={x} y={MIXER.y + 5} r={1.8} angle={-0.8 + (i % 3) * 0.7} />
            <Recess x={x - 0.6} y={MIXER.y + MIXER.h - 11} w={1.2} h={8} r={0.5} />
            <RoundedRect x={x - 2.2} y={MIXER.y + MIXER.h - 8 - (i % 3) * 1.5} width={4.4} height={2.2} r={0.5} color="#d7dae0" />
          </Group>
        );
      })}
      <Led x={MIXER.x + MIXER.w - 6} y={MIXER.y + 14} r={0.9} color="#5bff85" />
      <RoundedRect x={MIXER.x + 0.5} y={MIXER.y + 0.5} width={MIXER.w - 1} height={MIXER.h - 1} r={4} style="stroke" strokeWidth={1} color="#9a9faa" />

      {/* the risk label box: a printed card */}
      <Card x={RISK_BOX.x} y={RISK_BOX.y} w={RISK_BOX.w} h={RISK_BOX.h} r={5} fill="#0b0c10" edge="#5a4a22" width={1} />
    </Group>
  );
}

export function StagePlanFigure({
  keyItems,
  a11yLabel,
  openId,
  onOpen,
  risk,
  hint,
}: {
  keyItems: readonly string[];
  a11yLabel: string;
  openId: string | undefined;
  onOpen: (cardId: string) => void;
  risk: PlanRisk;
  hint: string;
}) {
  return (
    <FigureCanvas
      box={BOX}
      figureAnchor="ge.09.plan"
      keyAnchor="ge.09.key"
      keyItems={keyItems}
      swatches={KEY_SWATCHES}
      a11yLabel={a11yLabel}
      draw={() => <Drawing openId={openId} />}
      overlay={(k) => {
        const fit = risk ? riskLabelFit(risk.title, risk.word, k) : null;
        const head = fit ? fit.head : 'RISK LABEL';
        return (
        <>
          {/* one spoken description per drawing (owner answer F1): the plan's printed words are hidden from a screen reader;
              the RISK LABEL (a live region) and the touch spots below stay outside and keep their voice */}
          <FigWords>
            <FigLabels labels={LABELS} k={k} />
          </FigWords>
          <View pointerEvents="none" accessibilityLiveRegion="polite" style={{ position: 'absolute', left: (RISK_BOX.x + 6) * k, top: (RISK_BOX.y + 4) * k, width: (RISK_BOX.w - 12) * k }}>
            {/* the first line stays on ONE line (pass-1 redo G-ART2-005: it wrapped on a 360 pt wide phone) */}
            {head != null ? (
              <Text allowFontScaling={false} {...fitValue(figFont(9, k))} style={{ color: INK.muted, fontFamily: fonts.oswaldMedium, fontSize: figFont(9, k), lineHeight: figFont(9, k) * 1.2, letterSpacing: fit ? fit.headSpacing : 0.4 }}>
                {head}
              </Text>
            ) : null}
            {/* the risk words stay inside the box: fitted on one line, never under 9 pt (audit pass 2, G2-037); where one line
                at 9 pt cannot hold them they take two lines at 9 pt, never cut (pass-1 redo G-ART2-021) */}
            {risk && fit && fit.wordLines === 2 ? (
              <Text allowFontScaling={false} numberOfLines={2} style={{ color: risk.color, fontFamily: fonts.oswaldSemiBold, fontSize: 9, lineHeight: 9 * 1.2 }}>
                {risk.word}
              </Text>
            ) : (
              <Text allowFontScaling={false} {...(risk ? fitValue(figFont(11, k)) : null)} style={{ color: risk ? risk.color : INK.text, fontFamily: risk ? fonts.oswaldSemiBold : fonts.barlowMedium, fontSize: figFont(risk ? 11 : 9.5, k), lineHeight: figFont(risk ? 11 : 9.5, k) * 1.2 }}>{risk ? risk.word : hint}</Text>
            )}
          </View>
          {Object.entries(SPOTS).map(([cardId, s]) => {
            const route = ROUTES.find((r) => r.cardId === cardId);
            const open = cardId === openId;
            return (
              <WalkAnchor key={cardId} id={spotAnchor(9, cardId)} style={{ position: 'absolute', left: s.x * k - 22, top: s.y * k - 22, width: 44, height: 44 }}>
                <Pressable
                  onPress={() => onOpen(cardId)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: open }}
                  accessibilityLabel={`${s.name}: open its card`}
                  style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 22, borderWidth: !route && open ? 1.5 : 0, borderColor: INK.title }}
                >
                  {route ? <Text allowFontScaling={false} style={{ color: open ? '#1b1c20' : routeInk(route.letter), fontFamily: fonts.oswaldSemiBold, fontSize: figFont(10.5, k) }}>{route.letter}</Text> : null}
                </Pressable>
              </WalkAnchor>
            );
          })}
        </>
        );
      }}
    />
  );
}
