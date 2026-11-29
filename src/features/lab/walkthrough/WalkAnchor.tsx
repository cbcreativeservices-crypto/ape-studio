/**
 * WalkAnchor — names a part of a page so a walk can light it (plan 4.2): a
 * part of the reading area ("well:designedResponse"), the chips of one
 * control inside a group tray ("chip:pingpong"), or anything on a page with
 * no Rack Unit. A plain View that registers itself (register-only: nothing is
 * measured unless a walk asks). It changes no layout.
 */
import { useRef, type ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { useGuideRegion, type GuideRegionKey } from '../screenGuide/guideRegions';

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
  return (
    <View ref={ref} collapsable={false} style={style}>
      {children}
    </View>
  );
}
