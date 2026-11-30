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
import { Circle, DashPathEffect, Group, Line, LinearGradient, Path, Rect, RoundedRect, vec } from '@shopify/react-native-skia';
import { Pressable, Text, View } from 'react-native';
import { fonts } from '../../../../../theme/tokens';
import { WalkAnchor } from '../../../../../features/lab/walkthrough/WalkAnchor';
import { FigLabels, FigureCanvas, figFont } from '../../pages/DecisionCards';
import { spotAnchor } from '../../pages/cardWalk';
import { INK } from '../figureKey/types';
import { AMP_RACK, BADGE_R, BALANCED, BOX, DI, FEEDER, FEEDER_W, GUITAR, KEY_SWATCHES, LABELS, MIC, MIXER, RACK, REEL, RISK_BOX, ROUTES, SPOTS, STAGE, TRAY, UNBALANCED } from './geometry';

export type PlanRisk = { title: string; word: string; color: string } | null;

function Drawing({ openId }: { openId: string | undefined }) {
  const anyOpen = !!openId && ROUTES.some((r) => r.cardId === openId);
  return (
    <Group>
      {/* the stage */}
      <RoundedRect x={STAGE.x} y={STAGE.y} width={STAGE.w} height={STAGE.h} r={6} color="#15130f" />
      <RoundedRect x={STAGE.x + 0.5} y={STAGE.y + 0.5} width={STAGE.w - 1} height={STAGE.h - 1} r={6} style="stroke" strokeWidth={1} color="#3a342a" />

      {/* power: feeder, dimmer rack with its transformer, tray, reel */}
      <Path path={FEEDER} style="stroke" strokeWidth={FEEDER_W} strokeJoin="round" color="#ff8a1e" />
      <Path path={FEEDER} style="stroke" strokeWidth={1.2} strokeJoin="round" color="#ffd0a0" />
      <RoundedRect x={RACK.x} y={RACK.y} width={RACK.w} height={RACK.h} r={3}>
        <LinearGradient start={vec(RACK.x, RACK.y)} end={vec(RACK.x + RACK.w, RACK.y + RACK.h)} colors={['#3c4048', '#1c1e23']} />
      </RoundedRect>
      <RoundedRect x={RACK.x + 0.5} y={RACK.y + 0.5} width={RACK.w - 1} height={RACK.h - 1} r={3} style="stroke" strokeWidth={1} color="#9a9faa" />
      {/* transformer: two windings on one core */}
      <Rect x={RACK.x + 9} y={RACK.y + 34} width={30} height={18} color="#2a2c31" />
      <Circle cx={RACK.x + 17} cy={RACK.y + 43} r={6} style="stroke" strokeWidth={2} color="#c77a3a" />
      <Circle cx={RACK.x + 31} cy={RACK.y + 43} r={6} style="stroke" strokeWidth={2} color="#c77a3a" />
      {TRAY.map((t, i) => (
        <Group key={i}>
          <Rect x={t.x} y={t.y} width={t.w} height={t.h} color="#2a2218" />
          <Rect x={t.x + 0.5} y={t.y + 0.5} width={t.w - 1} height={t.h - 1} style="stroke" strokeWidth={1} color="#e0a35c" />
        </Group>
      ))}
      <Line p1={vec(324, 292)} p2={vec(324, 340)} color="#ff8a1e" strokeWidth={2} />
      <Line p1={vec(232, 338)} p2={vec(322, 338)} color="#ff8a1e" strokeWidth={2} />
      <RoundedRect x={AMP_RACK.x} y={AMP_RACK.y} width={AMP_RACK.w} height={AMP_RACK.h} r={3}>
        <LinearGradient start={vec(AMP_RACK.x, AMP_RACK.y)} end={vec(AMP_RACK.x, AMP_RACK.y + AMP_RACK.h)} colors={['#3c4048', '#1c1e23']} />
      </RoundedRect>
      <Circle cx={REEL.cx} cy={REEL.cy} r={REEL.r} color="#2a2c31" />
      {[REEL.r - 2, REEL.r - 5, REEL.r - 8].map((r) => (
        <Circle key={r} cx={REEL.cx} cy={REEL.cy} r={r} style="stroke" strokeWidth={1.6} color="#ff8a1e" />
      ))}
      <Circle cx={REEL.cx} cy={REEL.cy} r={3} color="#c9ccd2" />

      {/* signal: the guitar, its unbalanced lead, the DI and its balanced line */}
      <RoundedRect x={GUITAR.cx - 6} y={GUITAR.cy - 8} width={12} height={16} r={6} color="#6b4a2e" />
      <Path path={UNBALANCED} style="stroke" strokeWidth={2} color="#c9a6ff">
        <DashPathEffect intervals={[4, 3]} />
      </Path>
      <RoundedRect x={DI.x} y={DI.y} width={DI.w} height={DI.h} r={2} color="#9fd0ff" />
      <Path path={BALANCED} style="stroke" strokeWidth={5} strokeJoin="round" color="#9fd0ff" />
      <Path path={BALANCED} style="stroke" strokeWidth={2.2} strokeJoin="round" color="#0a0b0e" />

      {/* the four mic-line routes, each its own lane */}
      {ROUTES.map((r) => {
        const open = r.cardId === openId;
        return (
          <Path
            key={r.cardId}
            path={r.d}
            style="stroke"
            strokeWidth={open ? 4.2 : 2.6}
            strokeJoin="round"
            strokeCap="round"
            color={open ? INK.title : INK.signal}
            opacity={anyOpen && !open ? 0.55 : 1}
          />
        );
      })}
      <Circle cx={MIC.cx} cy={MIC.cy} r={MIC.r} color="#1b2a40" />
      <Circle cx={MIC.cx} cy={MIC.cy} r={MIC.r} style="stroke" strokeWidth={1.6} color={INK.signal} />
      {ROUTES.map((r) => (
        <Group key={`b${r.letter}`}>
          <Circle cx={r.badge.x} cy={r.badge.y} r={BADGE_R} color={r.cardId === openId ? INK.title : '#0d1a2b'} />
          <Circle cx={r.badge.x} cy={r.badge.y} r={BADGE_R} style="stroke" strokeWidth={1.4} color={r.cardId === openId ? '#fff2cc' : INK.signal} />
        </Group>
      ))}

      {/* the mixer */}
      <RoundedRect x={MIXER.x} y={MIXER.y} width={MIXER.w} height={MIXER.h} r={4}>
        <LinearGradient start={vec(MIXER.x, MIXER.y)} end={vec(MIXER.x, MIXER.y + MIXER.h)} colors={['#3c4048', '#1c1e23']} />
      </RoundedRect>
      <RoundedRect x={MIXER.x + 0.5} y={MIXER.y + 0.5} width={MIXER.w - 1} height={MIXER.h - 1} r={4} style="stroke" strokeWidth={1} color="#9a9faa" />

      {/* the risk label box */}
      <RoundedRect x={RISK_BOX.x} y={RISK_BOX.y} width={RISK_BOX.w} height={RISK_BOX.h} r={5} color="#0b0c10" />
      <RoundedRect x={RISK_BOX.x + 0.5} y={RISK_BOX.y + 0.5} width={RISK_BOX.w - 1} height={RISK_BOX.h - 1} r={5} style="stroke" strokeWidth={1} color="#5a4a22" />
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
      overlay={(k) => (
        <>
          <FigLabels labels={LABELS} k={k} />
          <View pointerEvents="none" accessibilityLiveRegion="polite" style={{ position: 'absolute', left: (RISK_BOX.x + 6) * k, top: (RISK_BOX.y + 4) * k, width: (RISK_BOX.w - 12) * k }}>
            <Text style={{ color: INK.muted, fontFamily: fonts.oswaldMedium, fontSize: figFont(9, k), lineHeight: figFont(9, k) * 1.2, letterSpacing: 0.4 }}>{risk ? `RISK LABEL · ${risk.title}` : 'RISK LABEL'}</Text>
            <Text style={{ color: risk ? risk.color : INK.text, fontFamily: risk ? fonts.oswaldSemiBold : fonts.barlowMedium, fontSize: figFont(risk ? 11 : 9.5, k), lineHeight: figFont(risk ? 11 : 9.5, k) * 1.2 }}>{risk ? risk.word : hint}</Text>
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
                  {route ? <Text style={{ color: open ? '#1b1c20' : INK.signal, fontFamily: fonts.oswaldSemiBold, fontSize: figFont(10.5, k) }}>{route.letter}</Text> : null}
                </Pressable>
              </WalkAnchor>
            );
          })}
        </>
      )}
    />
  );
}
