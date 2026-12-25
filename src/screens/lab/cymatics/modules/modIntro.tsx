/**
 * Module 1 — What Is Cymatics? (spec §1). Animated: air as a pressure wave,
 * the same vibration shaking a plate, sand walking to the still lines; node
 * vs antinode; why stable patterns appear only at resonance.
 */
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LabChip } from '../../LabShell';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../../../navigation/types';
import { colors, fonts } from '../../../../theme/tokens';
import { DEFAULT_PLATE, effectiveQ } from '../../../../features/cymatics/plateModes';
import { formatHz } from '../../../../features/cymatics/music';
import { requireVizPlate, skiaAvailable } from '../skiaGate';
import type { CymaticsModuleProps } from '../CymaticsModuleScreen';
import { P, PlateDemo, ResponseStrip, excitableModes } from './shared';
import { goToCymatics } from '../goToCymatics';
import { ExpandableFigure } from '../../kit/ExpandableFigure';
import { useDecorativeMotion } from '../../../../features/settings/decorativeMotion';
import { useStageTextScale } from '../../rack/stageAspect';

/** The honesty badge printed on a figure — grows with it in FULL SCREEN (D35). */
function FigBadge({ text }: { text: string }) {
  const s = useStageTextScale();
  return <Text style={[P.badge, { position: 'absolute', left: 8 * s, bottom: 6 * s, fontSize: 12 * s, letterSpacing: 1.2 * s }]}>{text}</Text>;
}

export function IntroModule({ width, focused }: CymaticsModuleProps) {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const viz = skiaAvailable ? requireVizPlate() : null;
  // The illustrative strip and phase view move on their own: decorative, gated
  // (owner ruling 2026-12-02). The sand demo answers the learner's AT/OFF chip: a lesson.
  const decorative = useDecorativeMotion();
  const spec = DEFAULT_PLATE;
  const modes = useMemo(() => excitableModes(spec), [spec]);
  const Q = useMemo(() => effectiveQ(spec.material, spec.damping), [spec]);
  const f1 = modes[0]?.hz ?? 300;
  // Start OFF resonance (learning pass D13): expectation first, then the surprise.
  const [atResonance, setAtResonance] = useState(false);
  const hz = atResonance ? f1 : f1 * 0.78;

  return (
    <View style={{ gap: 12 }}>
      <Text style={P.body}>
        Sound is a traveling change in pressure. In air, molecules bunch up and spread out as the wave passes — a compression, then a rarefaction — and each molecule only moves back and forth a tiny distance around where it started.
      </Text>
      {viz ? (
        // FULL SCREEN (house rule D35, 2026-09-30): a live figure in a document
        // page gets the kit's ⤢ button under it; the same strip is drawn at the
        // zoomed size (vizPlate scales its molecules with the box).
        <ExpandableFigure
          width={width}
          aspect={width / 96}
          title="PRESSURE WAVE"
          badge="Illustrative: air molecules in a longitudinal wave."
          render={(w, h) => (
            <View style={{ width: w, height: h, borderRadius: 10, overflow: 'hidden' }}>
              <viz.PressureWaveStrip width={w} height={h} running={focused && decorative} />
              <FigBadge text="Illustrative: air molecules in a longitudinal wave." />
            </View>
          )}
        />
      ) : null}

      <Text style={P.h}>VIBRATION MOVES THINGS</Text>
      <Text style={P.body}>
        Drive a thin plate with a tone and the plate flexes at that frequency. Sand or salt on top cannot stay where the surface is
        shaking hard — it is thrown off the moving regions and comes to rest where the plate is still. Liquids ripple, membranes bulge and strings
        swing from side to side. The material changes, but the physics stays the same.
      </Text>

      <View style={P.card}>
        <View style={P.chips}>
          <LabChip label={`At resonance · ${formatHz(f1)}`} selected={atResonance} onPress={() => setAtResonance(true)} />
          <LabChip label={`Off resonance · ${formatHz(f1 * 0.78)}`} selected={!atResonance} onPress={() => setAtResonance(false)} />
        </View>
        {!atResonance ? <Text style={P.caption}>Now tap AT RESONANCE — the drive level does not change, only the frequency.</Text> : null}
        <ExpandableFigure
          width={width - 26}
          aspect={1 / 0.66}
          title="SAND ON THE PLATE"
          badge="A simulation: a 240 mm aluminum plate, driven at the center."
          // The page's own AT / OFF RESONANCE chips ride along, docked under
          // the plate in full screen (they share this module's state).
          controls={
            <View style={[P.chips, { paddingHorizontal: 12 }]}>
              <LabChip label={`At resonance · ${formatHz(f1)}`} selected={atResonance} onPress={() => setAtResonance(true)} />
              <LabChip label={`Off resonance · ${formatHz(f1 * 0.78)}`} selected={!atResonance} onPress={() => setAtResonance(false)} />
            </View>
          }
          render={(w, h) => (
            <View style={{ width: w, height: h, borderRadius: 8, overflow: 'hidden' }}>
              <PlateDemo width={w} height={h} spec={spec} hz={hz} view="particles" running={focused} />
              <FigBadge text="A simulation: a 240 mm aluminum plate, driven at the center." />
            </View>
          )}
        />
        <ResponseStrip width={width - 26} modes={modes} Q={Q} hz={hz} fMin={60} fMax={2000} />
        <Text style={P.caption}>
          {atResonance
            ? 'On a resonance the plate moves a lot for very little drive, and the sand snaps into a stable figure within seconds.'
            : 'A little way off resonance the same drive barely moves the plate: the sand shivers in place and no figure forms.'}
        </Text>
      </View>

      <Text style={P.h}>NODE AND ANTINODE</Text>
      <Text style={P.body}>
        A <Text style={P.strong}>node</Text> is a place of minimal movement — the sand collects there. An <Text style={P.strong}>antinode</Text> is a place of maximal movement — the sand is thrown clear. Regions on opposite sides of a nodal line move in opposite directions: while one lobe rises, its neighbor falls.
      </Text>
      <ExpandableFigure
        width={width}
        aspect={1 / 0.66}
        title="PHASE VIEW"
        badge="Phase view: amber rises while violet falls."
        render={(w, h) => (
          <View style={{ width: w, height: h, borderRadius: 10, overflow: 'hidden' }}>
            <PlateDemo width={w} height={h} spec={spec} hz={f1} view="phase" running={focused && decorative} />
            <FigBadge text="Phase view: amber rises while violet falls." />
          </View>
        )}
      />

      <Text style={P.h}>WHY ONLY AT RESONANCE</Text>
      <Text style={P.body}>
        Every plate has a set of natural ways to flex — its <Text style={P.strong}>normal modes</Text>, each with its own frequency and its own pattern of still lines. Drive the plate near one of those frequencies and that mode responds strongly and cleanly, so the figure is sharp. Between those frequencies, several modes respond weakly at once and no clear figure forms.
      </Text>

      {/* ── THE QUESTION, NOT THE ANSWER (2026-09-18, design review) ────────────
          This card used to END the module by handing over the lab's whole
          conclusion in prose — geometry, dimensions, material, thickness,
          support, drive point, damping, the lot — and module 6 then asked the
          learner to discover it. A conclusion already read cannot be
          discovered, only confirmed, and confirmation produces none of the
          retention a violated prediction does. The spec's §0 asks for discovery
          in so many words.

          So it now asks, and hands them the instrument that answers it. The old
          text is not lost: it is what Change One Thing lets them find, and it
          belongs at the END of the series (design review #20). */}
      <View style={P.card}>
        <Text style={P.h}>BEFORE YOU GO ON — A QUESTION</Text>
        <Text style={P.body}>
          You have just seen a plate answer one tone. Here is the question this whole lab turns on:{' '}
          <Text style={P.strong}>
            if you played that exact same tone at a different plate, would you get the same figure?
          </Text>
        </Text>
        <Text style={P.body}>
          Decide before you look. Change One Thing puts two plates side by side, locks the tone, and lets you alter
          exactly one thing about the object — so whatever happens next, the sound was not what changed.
        </Text>
        <Pressable
          style={styles.goBtn}
          onPress={() => goToCymatics(navigation, 'CymaticsModule', { id: 'change' })}
          accessibilityRole="button"
          accessibilityLabel="Open Change One Thing and test your prediction"
        >
          <Text style={styles.goText}>OPEN CHANGE ONE THING ›</Text>
          <Text style={styles.goSub}>Two plates, one locked tone, one difference.</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  goBtn: {
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: 'rgba(255,198,77,.7)',
    backgroundColor: 'rgba(255,198,77,.12)',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 4,
    marginTop: 4,
  },
  goText: { fontFamily: fonts.oswaldSemiBold, fontSize: 14, letterSpacing: 1.2, color: colors.amber },
  goSub: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17, color: colors.textSecondary },
});
