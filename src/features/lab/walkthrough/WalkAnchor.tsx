/**
 * WalkAnchor — names a part of a page so a walk can light it (plan 4.2): a
 * part of the reading area ("well:designedResponse"), the chips of one
 * control inside a group tray ("chip:pingpong"), or anything on a page with
 * no Rack Unit. A plain View that registers itself (register-only: nothing is
 * measured unless a walk asks). It changes no layout.
 *
 * ADDITIVE (spot tips, 2026-11-29): a short, still tap inside it is reported
 * (walkFocus noteAnchorTap) so a tip about this control moves on when the
 * student taps it. Watching only: it never takes the touch, so the control
 * inside works exactly as before.
 */
import { useContext, useEffect, useRef, type ReactNode } from 'react';
import { Platform, View, type GestureResponderEvent, type StyleProp, type ViewStyle } from 'react-native';
import { useGuideRegion, type GuideRegionKey } from '../screenGuide/guideRegions';
import { anchorTapListening, noteAnchorTap } from './walkFocus';
import { InRackWell, noteWellAnchor } from './wellAnchors';

/** A touch that moved further than this, or lasted longer, is not a tap. */
const TAP_SLOP = 10;
const TAP_MAX_MS = 700;

export function WalkAnchor({
  id,
  style,
  children,
}: {
  id: `well:${string}` | `chip:${string}` | `${string}.${string}`;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const ref = useRef<View>(null);
  useGuideRegion(id as GuideRegionKey, ref);
  // Inside a Rack Unit's reading well: lit only where the well's window shows it (wellAnchors.ts).
  const wellPart = useContext(InRackWell);
  useEffect(() => (wellPart ? noteWellAnchor(id) : undefined), [id, wellPart]);
  const down = useRef<{ x: number; y: number; at: number } | null>(null);
  const start = (x: number, y: number) => {
    down.current = anchorTapListening() ? { x, y, at: Date.now() } : null;
  };
  const end = (x: number, y: number) => {
    const d = down.current;
    down.current = null;
    if (d && Math.abs(x - d.x) <= TAP_SLOP && Math.abs(y - d.y) <= TAP_SLOP && Date.now() - d.at <= TAP_MAX_MS) noteAnchorTap(id);
  };
  const touch = {
    onTouchStart: (e: GestureResponderEvent) => start(e.nativeEvent.pageX, e.nativeEvent.pageY),
    onTouchEnd: (e: GestureResponderEvent) => end(e.nativeEvent.pageX, e.nativeEvent.pageY),
  };
  // The browser preview has a mouse, and react-native-web sends it no touch
  // events (LabShell's same guard): watch the mouse there too (web only).
  const mouse =
    Platform.OS === 'web'
      ? ({
          onMouseDown: (e: { clientX: number; clientY: number }) => start(e.clientX, e.clientY),
          onMouseUp: (e: { clientX: number; clientY: number }) => end(e.clientX, e.clientY),
        } as object)
      : null;
  return (
    <View ref={ref} collapsable={false} style={style} {...touch} {...mouse}>
      {children}
    </View>
  );
}
