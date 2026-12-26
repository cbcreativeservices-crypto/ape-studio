/**
 * Lesson 1 drawing — HOW IT LOOKS: the rehearsal room (Skia, static), its
 * words laid over it, the KEY in the same frame, and below it THE RESPONSE
 * strip: the seven shared response steps, read from the lesson's own key
 * idea, in order (anchor 'sa.01.response'). No motion, no sound.
 *
 * Built ONCE (code audit S-C-006, 2026-12-14). The room never changes, yet a
 * tap on any card choice or quick check re-rendered the page and rebuilt all
 * of it (about 1,200 Skia nodes: 133 seats alone). Now the figure is memoised
 * (its props are the lesson's own constants, so a tap no longer reaches it)
 * and the scene is one element made once, so a new column width only rescales
 * it. Performance only: nothing drawn has changed.
 */
import { memo } from 'react';
import { Group } from '@shopify/react-native-skia';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../../../../../theme/tokens';
import { WalkAnchor } from '../../../../../features/lab/walkthrough/WalkAnchor';
import { FigLabels, FigureCanvas } from '../../../grounding/pages/DecisionCards';
import { FigWords } from '../figureWords';
import { SA_INK } from '../sharedA/ink';
import { Block, HazardMark, PersonMark } from '../sharedA/parts';
import { AisleRunner, CableRun, Console, DoorGap, ExitDoor, OverheadFixture, RoadCase, Room, SeatRow, StageDeck, TrussSpan } from '../sharedA/objects';
import { AISLE, BELOW, BOX, CABLE, CABLE_ENDS, CASE, DESK, EXIT_DOOR, EXIT_PATH, FIXTURE, KEY_SWATCHES, LABELS, MARKS, PEOPLE, ROOM, SEATS_LEFT, SEATS_RIGHT, STAGE, TRUSS, WALL, responseSteps } from './geometry';

function Drawing() {
  return (
    <Group>
      {/* the room: wood floor inside its walls, the exit opening cut through the right wall */}
      <Room b={ROOM} wall={WALL} floor="wood" />
      <DoorGap x={ROOM.x + ROOM.w - WALL} y={EXIT_DOOR.y} len={EXIT_DOOR.h} wall={WALL} />
      {/* seats, row by row, facing the stage */}
      {[...SEATS_LEFT, ...SEATS_RIGHT].map((s, i) => (
        <SeatRow key={i} b={s} fast />
      ))}
      {/* the required clear path to the exit, and the exit door with its push bar and sign */}
      <Block b={EXIT_PATH} fill={SA_INK.exitFill} stroke={SA_INK.exit} r={2} dash />
      <ExitDoor x={ROOM.x + ROOM.w - WALL} y={EXIT_DOOR.y} len={EXIT_DOOR.h} thick={WALL} inside={-1} />
      {/* the stage deck, the truss over it and the fixture hung from it; the area below, dashed */}
      <StageDeck b={STAGE} />
      <Block b={BELOW} fill={SA_INK.stopFill} stroke={SA_INK.stop} r={3} sw={1.4} dash />
      <TrussSpan x0={TRUSS.x0} x1={TRUSS.x1} y={TRUSS.y} />
      <OverheadFixture b={FIXTURE} chordY={TRUSS.y + 3.5} />
      {/* the main aisle (a carpet runner with its aisle lights) */}
      <AisleRunner b={AISLE} fast />
      {/* the mix desk and the loose cable across the aisle */}
      <Console b={DESK} />
      <CableRun d={CABLE} w={2.6} ends={CABLE_ENDS} />
      {/* the road case narrowing the exit path */}
      <RoadCase b={CASE} />
      {/* people, standing clear */}
      {PEOPLE.map((p, i) => (
        <PersonMark key={i} x={p.x} y={p.y} color={SA_INK[p.who]} />
      ))}
      {MARKS.map((m) => (
        <HazardMark key={m.n} x={m.x} y={m.y} />
      ))}
    </Group>
  );
}

/** The static scene, made once and handed to every draw (React skips an
 *  element it has already rendered). */
const DRAWING = <Drawing />;
const drawRoom = () => DRAWING;

export const RehearsalRoomFigure = memo(function RehearsalRoomFigure({ keyItems, a11yLabel, points }: { keyItems: readonly string[]; a11yLabel: string; points: readonly string[] }) {
  const steps = responseSteps(points);
  return (
    <View style={styles.wrap}>
      <FigureCanvas
        box={BOX}
        figureAnchor="sa.01.drawing"
        keyAnchor="sa.01.key"
        keyItems={keyItems}
        swatches={KEY_SWATCHES}
        a11yLabel={a11yLabel}
        draw={drawRoom}
        overlay={(k) => (
          <FigWords>
            <FigLabels labels={LABELS} k={k} />
          </FigWords>
        )}
      />
      <WalkAnchor id="sa.01.response" style={styles.strip}>
        <Text style={styles.stripHead}>THE RESPONSE · USED IN EVERY LESSON</Text>
        {steps.map((s, i) => (
          <View key={i} style={styles.step}>
            <View style={styles.num}>
              <Text allowFontScaling={false} style={styles.numText}>{i + 1}</Text>
            </View>
            <Text style={styles.stepText}>{s}</Text>
          </View>
        ))}
      </WalkAnchor>
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  strip: { borderRadius: 12, borderWidth: 1, borderColor: '#26262d', backgroundColor: '#0d0e12', padding: 10, gap: 6 },
  stripHead: { color: colors.amber, fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 1.4 },
  step: { flexDirection: 'row', alignItems: 'center', gap: 9, borderLeftWidth: 2, borderLeftColor: '#3a3d45', paddingLeft: 8, minHeight: 26 },
  num: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.2, borderColor: colors.amber, alignItems: 'center', justifyContent: 'center' },
  numText: { color: colors.amber, fontFamily: fonts.oswaldSemiBold, fontSize: 11 },
  stepText: { flex: 1, color: colors.textPrimary, fontFamily: fonts.barlowMedium, fontSize: 14, lineHeight: 19 },
});
