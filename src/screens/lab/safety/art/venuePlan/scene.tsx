/**
 * Lesson 6 drawing — HOW IT LOOKS: the venue plan (Skia, static per view) with
 * its words over it and the KEY in the same frame. BEFORE / AFTER is the
 * learner's own switch above the drawing (anchor 'sa.06.before_after'); the
 * ROUTE CHECK box (anchor 'sa.06.conflicts') says in words what each view
 * blocks or keeps clear. A view change redraws at once: no motion, no sound.
 */
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View as RNView } from 'react-native';
import { BlurMask, Circle, DashPathEffect, Group, Line, LinearGradient, Path, Rect, RoundedRect, vec } from '@shopify/react-native-skia';
import { Body, Card } from '../../../grounding/art/sharedB/finish';
import { colors, fonts } from '../../../../../theme/tokens';
import { WalkAnchor } from '../../../../../features/lab/walkthrough/WalkAnchor';
import { FigLabels, FigureCanvas } from '../../../grounding/pages/DecisionCards';
import { FigWords } from '../figureWords';
import { SA_INK } from '../sharedA/ink';
import { Block, Run, ZoneAnchors } from '../sharedA/parts';
import { AisleRunner, Barrier, CableProtector, CableRun, Console, DoorGap, ExitDoor, OpenPanel, RoadCase, Room, SeatRow, StageDeck, WetPatch, WordPlate } from '../sharedA/objects';
import {
  ACCESS, ACCESS_CASE, AISLE, BAR, BOX, CABLE_AFTER, CABLE_BEFORE, CABLE_PROPOSED, CHECK_BOX, CONFLICTS, CORRIDOR, DESK, ENTRANCE, EXIT_CASES, EXIT_DOOR, EXIT_PATH, KEY_SWATCHES, LAMP, PANEL,
  PANEL_BARRIER, PROTECTOR, ROOM, SEATS, STAGE, STEP_EDGE, STORAGE, STORED_CASE, TILE, VIEW_WORDS, WET, WET_BARRIER, WINGS, ZONES, labelsFor, routeCheck, type View,
} from './geometry';

/** A bar counter in plan: a wood top with its lit front edge, the brass foot
 *  rail along the customer side and a dark plate where its name sits. */
function BarCounter() {
  const b = BAR;
  return (
    <Group>
      <Body x={b.x} y={b.y} w={b.w} h={b.h} r={2} ramp={['#6a4a2c', '#553a22', '#432c19', '#331f10']} outline="#140b04" />
      <Line p1={vec(b.x + 2, b.y + 1.6)} p2={vec(b.x + b.w - 2, b.y + 1.6)} color="rgba(255,220,170,0.35)" strokeWidth={0.6} />
      <Line p1={vec(b.x + 1, b.y - 2)} p2={vec(b.x + b.w - 1, b.y - 2)} color="#3a2a10" strokeWidth={1.8} strokeCap="round" />
      <Line p1={vec(b.x + 1, b.y - 2.2)} p2={vec(b.x + b.w - 1, b.y - 2.2)} color="#e7c56e" strokeWidth={1} strokeCap="round" />
      <WordPlate x={b.x + b.w / 2 - 12} y={b.y + 3.5} w={24} h={11} />
    </Group>
  );
}

/** The step down into the wings: a stair nosing along the stage edge. AFTER
 *  it carries the yellow edge marking and a step light lights it; BEFORE it
 *  is an unmarked dark edge. */
function StepEdge({ after }: { after: boolean }) {
  return (
    <Group>
      <Rect x={279} y={14} width={4} height={56} color="rgba(0,0,0,0.55)" />
      {after ? (
        <Group>
          <Rect x={LAMP.x - 26} y={LAMP.y - 26} width={44} height={36} color="rgba(255,212,121,0.10)">
            <BlurMask blur={8} style="normal" />
          </Rect>
          <Path path={STEP_EDGE} style="stroke" strokeWidth={4} color={SA_INK.edge} />
          <Path path={STEP_EDGE} style="stroke" strokeWidth={4} color="#2a2205">
            <DashPathEffect intervals={[3, 9]} />
          </Path>
          <RoundedRect x={LAMP.x - 3.5} y={LAMP.y - 2.5} width={7} height={5} r={1.2} color="#2c2e34" />
          <Circle cx={LAMP.x} cy={LAMP.y} r={7} color="rgba(255,212,121,0.22)">
            <BlurMask blur={3} style="normal" />
          </Circle>
          <Circle cx={LAMP.x} cy={LAMP.y} r={2.2} color={SA_INK.edge} />
        </Group>
      ) : (
        <Group>
          <Path path={STEP_EDGE} style="stroke" strokeWidth={2.4} color="#3a3d45" />
          <RoundedRect x={LAMP.x - 3.5} y={LAMP.y - 2.5} width={7} height={5} r={1.2} color="#1b1c20" />
          <Circle cx={LAMP.x} cy={LAMP.y} r={1.6} color="#3a3d45" />
        </Group>
      )}
    </Group>
  );
}

function Drawing({ view }: { view: View }) {
  const after = view === 'after';
  const W = 4;
  return (
    <Group>
      <Room b={ROOM} wall={W} floor="concrete" />
      {/* the public corridor (sealed tile) and the entrance through the bottom wall */}
      <Rect x={CORRIDOR.x} y={CORRIDOR.y} width={CORRIDOR.w} height={CORRIDOR.h}>
        <LinearGradient start={vec(CORRIDOR.x, CORRIDOR.y)} end={vec(CORRIDOR.x + CORRIDOR.w * 0.3, CORRIDOR.y + CORRIDOR.h)} colors={['#1d2026', '#171a20', '#14161b']} />
      </Rect>
      <Path path={TILE} style="stroke" strokeWidth={0.4} color="rgba(255,255,255,0.05)" />
      <DoorGap x={ENTRANCE.x} y={ROOM.y + ROOM.h - W} len={ENTRANCE.w} wall={W} vertical={false} />
      {/* the side exit: the door in the left wall, its push bar and sign, and its clear path */}
      <DoorGap x={ROOM.x} y={EXIT_DOOR.y} len={EXIT_DOOR.h} wall={W} />
      {/* seats and the main aisle */}
      {SEATS.map((s, i) => (
        <SeatRow key={i} b={s} />
      ))}
      <Block b={EXIT_PATH} fill={SA_INK.exitFill} stroke={SA_INK.exit} r={2} dash />
      <ExitDoor x={ROOM.x} y={EXIT_DOOR.y} len={EXIT_DOOR.h} thick={W} inside={1} />
      <AisleRunner b={AISLE} />
      {/* the stage and the wings, with the step between them */}
      <StageDeck b={STAGE} r={4} />
      <Body x={WINGS.x} y={WINGS.y} w={WINGS.w} h={WINGS.h} r={3} ramp={['#1a1c21', '#141619', '#101216', '#0d0e11']} outline={SA_INK.floorEdge} shadow={false} />
      <StepEdge after={after} />
      {/* the mix desk and the cable */}
      <Console b={DESK} />
      {after ? (
        <Group>
          <CableRun d={CABLE_AFTER} w={2.4} ends={[{ x: 252, y: 90, dx: 0, dy: 1 }]} />
          <CableProtector b={PROTECTOR} along="v" />
        </Group>
      ) : (
        <Group>
          <CableRun d={CABLE_BEFORE} w={2.4} ends={[{ x: 230, y: 100, dx: 1, dy: 0 }]} />
          <Run d={CABLE_PROPOSED} color={SA_INK.cable} w={2} dash />
          {EXIT_CASES.map((c, i) => (
            <RoadCase key={i} b={c} plate={false} />
          ))}
        </Group>
      )}
      {/* the floor panel, open */}
      <OpenPanel b={PANEL} rim={after ? '#5a4d33' : SA_INK.vehicle} />
      {after ? <Barrier b={PANEL_BARRIER} /> : null}
      {/* the bar and the wet patch beside it */}
      <BarCounter />
      <WetPatch cx={WET.cx} cy={WET.cy} rx={WET.rx} ry={WET.ry} color={SA_INK.wet} />
      {after ? <Barrier b={WET_BARRIER} /> : null}
      {/* the step-free route and the case on it (or in storage) */}
      <Run d={ACCESS} color={SA_INK.access} w={3} />
      {after ? (
        <Group>
          <Block b={STORAGE} stroke="#5a5d66" r={3} dash />
          <RoadCase b={STORED_CASE} plate={false} />
        </Group>
      ) : (
        <RoadCase b={ACCESS_CASE} plate={false} />
      )}
      {/* conflicts (BEFORE only) */}
      {!after
        ? CONFLICTS.map((c, i) => (
            <Group key={i}>
              <Circle cx={c.x} cy={c.y} r={10} style="stroke" strokeWidth={3.2} color="rgba(0,0,0,0.55)" />
              <Circle cx={c.x} cy={c.y} r={10} style="stroke" strokeWidth={2} color={SA_INK.stop} />
            </Group>
          ))
        : null}
      {/* the route check box */}
      <Card x={CHECK_BOX.x} y={CHECK_BOX.y} w={CHECK_BOX.w} h={CHECK_BOX.h} r={5} fill="#0b0c10" edge={routeCheck(view).some((r) => r.blocked) ? 'rgba(255,107,94,0.7)' : 'rgba(91,255,133,0.6)'} width={1} head={16} />
    </Group>
  );
}

export function VenuePlanFigure({ keyItems, a11yLabel, onView }: { keyItems: readonly string[]; a11yLabel: string; /** Told of every BEFORE / AFTER tap, so the page can report the view to the guide. */ onView?: (view: 'before' | 'after') => void }) {
  const [view, setView] = useState<View>('before');
  const check = routeCheck(view)
    .map((r) => r.text)
    .join('; ');
  return (
    <RNView style={styles.wrap}>
      <WalkAnchor id="sa.06.before_after" style={styles.switchRow}>
        {(['before', 'after'] as const).map((v) => (
          <Pressable
            key={v}
            onPress={() => {
              setView(v);
              onView?.(v);
            }}
            accessibilityRole="button"
            accessibilityState={{ selected: view === v }}
            accessibilityLabel={`${VIEW_WORDS[v]} view`}
            style={({ pressed }) => [styles.switchKey, view === v && styles.switchOn, pressed && styles.pressed]}
          >
            <Text style={[styles.switchText, view === v && styles.switchTextOn]}>{VIEW_WORDS[v]}</Text>
          </Pressable>
        ))}
      </WalkAnchor>
      <FigureCanvas
        box={BOX}
        figureAnchor="sa.06.plan"
        keyAnchor="sa.06.key"
        keyItems={keyItems}
        swatches={KEY_SWATCHES}
        a11yLabel={`${a11yLabel} Showing ${VIEW_WORDS[view]}. Route check: ${check}.`}
        draw={() => <Drawing view={view} />}
        overlay={(k) => (
          <>
            <ZoneAnchors zones={ZONES} k={k} />
            <FigWords>
              <FigLabels labels={labelsFor(view)} k={k} />
            </FigWords>
          </>
        )}
      />
    </RNView>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  switchRow: { flexDirection: 'row', gap: 8 },
  switchKey: { flex: 1, minHeight: 44, borderRadius: 9, borderWidth: 1, borderColor: '#34343c', backgroundColor: '#121216', alignItems: 'center', justifyContent: 'center' },
  switchOn: { borderColor: colors.amber, backgroundColor: '#1a160c' },
  pressed: { opacity: 0.75 },
  switchText: { color: colors.textSecondary, fontFamily: fonts.oswaldMedium, fontSize: 14, letterSpacing: 1.2 },
  switchTextOn: { color: colors.amber },
});
