/**
 * KitPlan — the shared 5-piece kit seen from above, with the stage or the
 * studio around it (LESSON_JOURNEY §6 stage 3, §8). Every Lab 1 drum lesson
 * shows THIS kit (owner ruling 2026-10-05) and lights its own drum.
 *
 * Every object is an illustrated real object from the shared drum family
 * (drums/DrumArt.tsx): coated heads on chrome hoops with their lugs and rods,
 * the rack toms tilted toward the player on their mount, the floor tom on its
 * legs, lathed bronze cymbals on boom stands, the hi-hat and its pedal, the
 * kick and its pedal, a padded throne — lit from the upper left. M01 draws
 * its own kick with its own art (its top cutaway, the drawing every M01 page
 * uses). Positions are a typical right-handed layout (the badge says so).
 *
 * Nothing moves (D8). A tap names an item; the dock's ITEM fader is the
 * no-tap path to the same cards.
 *
 * Collision pass 2026-10-15 (owner): the stage, the studio room, the rug and
 * every object's footprint come from kitPlanLayout.ts (pure; the overlap
 * test reads it): the drummer's fill beside the kit, the stage lip
 * downstage of the downstage wedge, a room round the whole kit, the words
 * clear of every object. STUDIO: no wedges — the drummer's own headphone
 * mixer, fed from the CONTROL ROOM box on the wall behind the drummer.
 */
import { useMemo, type ReactElement, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { BlurMask, Canvas, Circle, DashPathEffect, Group, Line, LinearGradient, Path, RadialGradient, Skia, vec } from '@shopify/react-native-skia';
import { Wedge2WayTop } from './wedge2Way';
import { useStageTextScale } from '../../../rack/stageAspect';
import type { SettingItem, VariantId, Vec3, Wedge } from '../../engine/model/types.ts';
import { fitXform } from '../../engine/geometry/frame.ts';
import { StaticLabels, type StaticLabel } from '../../engine/scene/StaticLabels';
import { KIT, KIT_CYMBALS, KIT_DRUMS, PLAN_HARDWARE, hihatPedalGeom, planLabelAt, type KitDrumId, type PlanId } from './kitPlanModel.ts';
import { AUDIENCE_MARK, KITPLAN_BOX, KITPLAN_ROOM, KITPLAN_RUG, KITPLAN_STAGE, kitCue, kitPlanFoots, kitPlanHit, planItemRect, planWedges } from './kitPlanLayout.ts';
import { clearOfFoots, planTurn, type PlanFoot } from './planFoot.ts';
import { CueMixPlan } from './monitoring/CueMixPlan';
import { cueCables, cueLabels } from './monitoring/cueMix.ts';
import { CymbalPlan, DrumPlan, KickFromAbove, topTransform } from './drums/DrumArt';
import { KICK_22x18 } from './drums/drumSpec.ts';

const AMBER = '#ffc64d';
const ORIGIN: Vec3 = { x: 0, y: 0, z: 0 };
const GREY = '#8a8f9c';
type SkPath = ReturnType<typeof Skia.Path.Make>;

export type KitPlanScene = 'kit' | 'stage' | 'studio';
export type KitPlanProps = {
  w: number;
  h: number;
  scene: KitPlanScene;
  variant: VariantId;
  /** The lesson's setting items (labels, and which plan items each stands for). */
  items: readonly SettingItem[];
  /** The plan item that is the lesson's own drum (always named). */
  own: PlanId | readonly PlanId[];
  /** M01: its own art draws its drum on the plan (the kick's top cutaway). */
  OwnArt?: (p: { view: 'top'; variant: VariantId }) => ReactElement;
  /** Where the lesson's frame origin sits on the plan (its wedges are in it). */
  offset?: Vec3;
  /** A cymbal lesson's own cymbal the shared kit does not draw (or its ring),
   *  drawn over the kit in the plan's transform; its footprint and its name
   *  join the plan's (one label layout, clear of every object). */
  overlay?: ReactNode;
  overlayFoots?: readonly PlanFoot[];
  overlayLabels?: readonly StaticLabel[];
  wedges: readonly Wedge[];
  /** The chosen ITEM id (lesson.setting.items), or null. */
  highlight: string | null;
  onTap: (itemId: string) => void;
  accessibilityLabel: string;
};

/* ── builders (mm) ── */
function legsPath(c: { u: number; v: number }, r0: number, r1: number, n: number, phase: number): SkPath {
  const p = Skia.PathBuilder.Make();
  for (let k = 0; k < n; k++) {
    const a = phase + (k / n) * 2 * Math.PI;
    p.moveTo(c.u + Math.cos(a) * r0, c.v + Math.sin(a) * r0);
    p.lineTo(c.u + Math.cos(a) * r1, c.v + Math.sin(a) * r1);
  }
  return p.build();
}
function lathe(c: { u: number; v: number }, r: number): SkPath {
  const p = Skia.PathBuilder.Make();
  for (let q = r * 0.3; q < r - 4; q += 11) p.addCircle(c.u, c.v, q);
  return p.build();
}
function poly(pts: readonly { u: number; v: number }[]): SkPath {
  const p = Skia.PathBuilder.Make();
  pts.forEach((q, i) => (i === 0 ? p.moveTo(q.u, q.v) : p.lineTo(q.u, q.v)));
  p.close();
  return p.build();
}
function rr(x: number, y: number, w: number, h: number, r: number): SkPath {
  const p = Skia.PathBuilder.Make();
  p.addRRect(Skia.RRectXY(Skia.XYWHRect(x, y, w, h), r, r));
  return p.build();
}
let hatch: SkPath | null = null;
function hatchPath(): SkPath {
  if (hatch) return hatch;
  const pB = Skia.PathBuilder.Make();
  for (let k = -3000; k < 3000; k += 46) {
    pB.moveTo(k, -1200);
    pB.lineTo(k + 2400, 1200);
  }
  const p = pB.build();
  hatch = p;
  return p;
}

export { PLAN_HARDWARE } from './kitPlanModel.ts';

function HiHatArt({ hi }: { hi: boolean }) {
  const h = KIT_CYMBALS.hihat;
  const c = { u: h.c.x, v: h.c.z };
  const r = h.d / 2;
  const legs = useMemo(() => legsPath(c, 30, r + 110, 3, Math.PI / 2), []); // eslint-disable-line react-hooks/exhaustive-deps
  const rings = useMemo(() => lathe(c, r), []); // eslint-disable-line react-hooks/exhaustive-deps
  const pedal = hihatPedalGeom();
  const board = useMemo(() => {
    const q = Skia.PathBuilder.Make();
    pedal.corners.forEach((c, i) => (i === 0 ? q.moveTo(c.u, c.v) : q.lineTo(c.u, c.v)));
    q.close();
    return q.build();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Group>
      <Circle cx={c.u + 14} cy={c.v + 18} r={r + 10} color="#000" opacity={0.5}>
        <BlurMask blur={16} style="normal" />
      </Circle>
      <Path path={legs} style="stroke" strokeWidth={9} color="#9aa0ab" strokeCap="round" />
      {/* footboard toward the throne */}
      <Path path={board}>
        <LinearGradient start={vec(pedal.toe.u, pedal.toe.v)} end={vec(pedal.heel.u, pedal.heel.v)} colors={['#c8ccd4', '#8a8f99', '#4a4e57']} />
      </Path>
      <Circle cx={c.u} cy={c.v} r={r}>
        <RadialGradient c={vec(c.u - r * 0.4, c.v - r * 0.45)} r={r * 1.8} colors={['#f6d58f', '#d2a04a', '#9a6a24', '#5e3e12']} />
      </Circle>
      <Path path={rings} style="stroke" strokeWidth={1.6} color="#5e3e12" opacity={0.4} />
      <Circle cx={c.u} cy={c.v} r={r * 0.32}>
        <RadialGradient c={vec(c.u - 18, c.v - 20)} r={r * 0.45} colors={['#fff0c4', '#d9a85a', '#8a5e1e']} />
      </Circle>
      <Circle cx={c.u} cy={c.v} r={14} color="#1a1b1f" />
      <Circle cx={c.u} cy={c.v} r={r} style="stroke" strokeWidth={3} color="#7a5418" />
      {hi ? <Circle cx={c.u} cy={c.v} r={r + 40} style="stroke" strokeWidth={9} color={AMBER} /> : null}
    </Group>
  );
}

function ThroneArt({ hi }: { hi: boolean }) {
  const t = KIT.throne;
  const legs = useMemo(() => legsPath(t.c, 40, t.r + 120, 3, Math.PI / 6), [t]);
  return (
    <Group>
      <Path path={legs} style="stroke" strokeWidth={11} color="#7a7f8a" strokeCap="round" />
      <Circle cx={t.c.u + 12} cy={t.c.v + 16} r={t.r + 6} color="#000" opacity={0.55}>
        <BlurMask blur={14} style="normal" />
      </Circle>
      <Circle cx={t.c.u} cy={t.c.v} r={t.r}>
        <RadialGradient c={vec(t.c.u - t.r * 0.35, t.c.v - t.r * 0.4)} r={t.r * 1.7} colors={['#4a4e57', '#24262c', '#0e0f12']} />
      </Circle>
      <Circle cx={t.c.u} cy={t.c.v} r={t.r - 18} style="stroke" strokeWidth={2.5} color="#5d616c" opacity={0.8}>
        <DashPathEffect intervals={[8, 7]} />
      </Circle>
      {hi ? <Circle cx={t.c.u} cy={t.c.v} r={t.r + 40} style="stroke" strokeWidth={9} color={AMBER} /> : null}
    </Group>
  );
}

/** The double tom holder on the kick: a post and an arm to each rack tom. */
function TomMountPlan() {
  const p = useMemo(() => {
    const post = PLAN_HARDWARE.tomPost;
    const arms = Skia.PathBuilder.Make();
    for (const id of ['tom1', 'tom2'] as const) {
      const d = KIT_DRUMS[id];
      const R = d.spec.d.mm / 2;
      const dx = post.u - d.c.x;
      const dz = post.v - d.c.z;
      const l = Math.hypot(dx, dz);
      arms.moveTo(post.u, post.v);
      arms.lineTo(d.c.x + (dx / l) * (R + 20), d.c.z + (dz / l) * (R + 20));
    }
    return arms.build();
  }, []);
  const post = PLAN_HARDWARE.tomPost;
  return (
    <Group>
      <Path path={p} style="stroke" strokeWidth={15} strokeCap="round" color="#16171b" />
      <Path path={p} style="stroke" strokeWidth={10} strokeCap="round" color="#8a8f99" />
      <Circle cx={post.u} cy={post.v} r={22} color="#1b1c21" />
      <Circle cx={post.u} cy={post.v} r={22} style="stroke" strokeWidth={4} color="#b6bbc5" />
    </Group>
  );
}

/** A 2-way floor wedge from above, at true size (shared/wedge2Way.tsx):
 *  its sloped baffle — woofer and horn behind the grille — facing `faces`,
 *  the flat top panel and rear input at the back. */
export function WedgePlan({ at, faces, hi }: { at: Vec3; faces: Vec3; hi: boolean }) {
  const ang = Math.atan2(faces.z, faces.x);
  return (
    <Group transform={[{ translateX: at.x }, { translateY: at.z }, { rotate: ang }]}>
      <Wedge2WayTop shadow highlight={hi ? AMBER : undefined} highlightW={14} />
    </Group>
  );
}

/** The plan items an item stands for (default: its own id). */
export function planIdsOf(it: Pick<SettingItem, 'id' | 'planIds'>): readonly string[] {
  return it.planIds && it.planIds.length ? it.planIds : [it.id];
}

export function KitPlan({ w, h, scene, variant, items, own: ownIn, OwnArt, offset = ORIGIN, overlay, overlayFoots, overlayLabels, wedges, highlight, onTap, accessibilityLabel }: KitPlanProps) {
  const textScale = useStageTextScale();
  const box = scene === 'kit' ? KITPLAN_BOX.kit : KITPLAN_BOX.wide;
  // DOWNSTAGE = BOTTOM (owner 2026-10-16): the stage is drawn turned, the audience below.
  const T = useMemo(() => planTurn(scene === 'stage'), [scene]);
  const xf = useMemo(() => fitXform('top', T.rect(box), w, h, 6), [w, h, box, T]);
  const space = useMemo(() => poly(KIT.playerSpace), []);
  const isOwn = (id: string) => (typeof ownIn === 'string' ? ownIn === id : ownIn.includes(id));
  // The lesson's wedges are in its own frame: onto the plan.
  const stageWedges = scene === 'stage' ? planWedges(wedges, offset) : [];
  // Every object's footprint (collision pass 2026-10-15): the words keep
  // clear of them; a name with no clear spot beside its object moves to
  // free space with a leader back to it.
  const foots = useMemo(() => kitPlanFoots(scene, wedges, offset, overlayFoots ?? []), [scene, wedges, offset, overlayFoots]);
  // Studio: the drummer's personal headphone mixer, fed from the control room.
  const cue = scene === 'studio' ? kitCue() : null;
  const rug = useMemo(() => rr(KITPLAN_RUG.u0, KITPLAN_RUG.v0, KITPLAN_RUG.u1 - KITPLAN_RUG.u0, KITPLAN_RUG.v1 - KITPLAN_RUG.v0, 30), []);
  const audience = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    const u = KITPLAN_STAGE.audienceU;
    for (const v of [-320, 0, 320]) {
      p.moveTo(u - 170, v);
      p.lineTo(u + 40, v);
      p.moveTo(u + 4, v - 34);
      p.lineTo(u + 40, v);
      p.lineTo(u + 4, v + 34);
    }
    return p.build();
  }, []);
  const walls = useMemo(() => {
    const r = KITPLAN_ROOM;
    const p = Skia.PathBuilder.Make();
    p.addRect(Skia.XYWHRect(r.u0, r.v0, r.u1 - r.u0, r.v1 - r.v0));
    return p.build();
  }, []);
  const panels = useMemo(() => {
    const r = KITPLAN_ROOM;
    const p = Skia.PathBuilder.Make();
    for (let u = r.u0 + 220; u < r.u1 - 200; u += 520) {
      p.addRRect(Skia.RRectXY(Skia.XYWHRect(u, r.v0 + 10, 300, 46), 8, 8));
      p.addRRect(Skia.RRectXY(Skia.XYWHRect(u, r.v1 - 56, 300, 46), 8, 8));
    }
    return p.build();
  }, []);
  const booms = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    const feet = Skia.PathBuilder.Make();
    for (const id of ['crash1', 'crash2', 'ride'] as const) {
      const f = PLAN_HARDWARE.booms[id];
      const c = KIT_CYMBALS[id].c;
      p.moveTo(f.u, f.v);
      p.lineTo(c.x, c.z);
      for (let k = 0; k < 3; k++) {
        const a = Math.PI / 6 + (k * 2 * Math.PI) / 3;
        feet.moveTo(f.u, f.v);
        feet.lineTo(f.u + Math.cos(a) * 120, f.v + Math.sin(a) * 120);
      }
    }
    return { p: p.build(), feet: feet.build() };
  }, []);

  // Which plan items are lit: those of the chosen item, and the lesson's own drum.
  const chosen = items.find((i) => i.id === highlight);
  const litIds = new Set<string>(chosen ? planIdsOf(chosen) : []);
  const hi = (id: string) => litIds.has(id);
  const shownHere = (i: SettingItem) => i.scene === 'all' || i.scene === scene;
  const itemOfPlan = (pid: string) => items.find((i) => shownHere(i) && planIdsOf(i).includes(pid)) ?? null;

  const labels: StaticLabel[] = [];
  const k = xf.s / textScale;
  const addItem = (it: SettingItem) => {
    for (const pid of planIdsOf(it)) {
      const tone = highlight === it.id ? ('amber' as const) : undefined;
      if (pid === 'room') {
        if (scene !== 'studio') continue;
        const r = KITPLAN_ROOM;
        labels.push({ id: `${it.id}:${pid}`, text: it.short, u: r.u0 + 60, v: r.v0 + 130, align: 'left', point: { u: r.u0, v: r.v0 + 130 }, tone });
        break;
      }
      // The words go just outside the object's own footprint (below, right,
      // left, above), else into free space with a leader back to it.
      // the audience's name keeps a little air from its outer arrows
      const own = pid === 'audience' ? (scene === 'stage' ? { ...AUDIENCE_MARK, v0: AUDIENCE_MARK.v0 - 140, v1: AUDIENCE_MARK.v1 + 140 } : null) : planItemRect(foots, pid);
      if (own) {
        const [first, ...alts] = T.places(own, k);
        labels.push({ id: `${it.id}:${pid}`, text: it.short, u: first.u, v: first.v, align: first.align, alts, point: { u: (own.u0 + own.u1) / 2, v: (own.v0 + own.v1) / 2 }, tone });
        break;
      }
      const at = pid === 'audience' ? null : planLabelAt(pid);
      if (!at) continue;
      labels.push({ id: `${it.id}:${pid}`, text: it.short, u: at.u, v: at.v, align: at.align, point: { u: at.u, v: at.v }, tone });
      break;
    }
  };
  // The chosen item first (it wins every collision), then the lesson's own drum.
  const visible = items.filter(shownHere);
  if (chosen) addItem(chosen);
  const ownItem = visible.find((i) => planIdsOf(i).some((p) => isOwn(p)));
  if (ownItem) addItem(ownItem);
  for (const l of overlayLabels ?? []) labels.push(l);
  for (const it of visible) addItem(it);
  labels.push({ id: 'space', text: 'PLAYER’S SPACE', short: 'KEEP CLEAR', u: -1000, v: 125, align: 'left', point: { u: -900, v: 150 }, tone: 'illustrative' });
  if (cue) for (const l of cueLabels(cue)) labels.push({ ...l, tone: 'illustrative' });
  const seen = new Set<string>();
  const uniq = labels.filter((l) => {
    const k = l.id.split(':')[0];
    return seen.has(k) ? false : (seen.add(k), true);
  });

  const tap = (x: number, y: number) => {
    const { u, v } = T.unPt({ u: (x - xf.ox) / xf.s, v: (y - xf.oy) / xf.s });
    const pid = kitPlanHit(scene, stageWedges.map((wd) => ({ id: wd.id, u: wd.p.x, v: wd.p.z })), u, v, 20 / xf.s);
    const it = pid ? itemOfPlan(pid) : null;
    if (it) onTap(it.id);
  };
  // The lesson's own drum is ringed in amber always (unless its own art draws
  // it, as M01's kick does); a chosen item is ringed too.
  const drum = (id: KitDrumId, dim = 1, dashed = false) => (
    <Group key={id} transform={topTransform(KIT_DRUMS[id])}>
      <DrumPlan drum={KIT_DRUMS[id]} highlight={hi(id) || (isOwn(id) && !OwnArt)} dim={dim} dashed={dashed} />
    </Group>
  );

  return (
    <View style={{ width: w, height: h }}>
      <Pressable onPress={(e) => tap(e.nativeEvent.locationX, e.nativeEvent.locationY)} accessible={false} style={{ width: w, height: h }}>
        <Canvas style={{ width: w, height: h }} accessible accessibilityRole="image" accessibilityLabel={cue ? `${accessibilityLabel} The drummer’s own headphone mixer stands at the drummer’s right, with the headphones resting on the throne. The mixer’s cable runs back to the control room box on the wall behind.` : accessibilityLabel}>
          <Group transform={[{ translateX: xf.ox }, { translateY: xf.oy }, { scale: xf.s }, { rotate: T.rotate }]}>
            {scene === 'studio' ? (
              <>
                <Path path={walls} style="stroke" strokeWidth={40} color="#2a2c32" />
                <Path path={panels} color="#3a3d52" />
                <Path path={panels} style="stroke" strokeWidth={3} color="#5d6a84" />
              </>
            ) : null}
            {scene === 'stage' ? (
              <>
                <Line p1={vec(KITPLAN_STAGE.lipU, box.v0 + 40)} p2={vec(KITPLAN_STAGE.lipU, box.v1 - 40)} color="#5d616c" strokeWidth={8}>
                  <DashPathEffect intervals={[40, 26]} />
                </Line>
                <Path path={audience} style="stroke" strokeWidth={14} color="#aab0bd" strokeCap="round" strokeJoin="round" />
              </>
            ) : null}
            <Path path={rug}>
              <LinearGradient start={vec(KITPLAN_RUG.u0, KITPLAN_RUG.v0)} end={vec(KITPLAN_RUG.u1, KITPLAN_RUG.v1)} colors={['#3a1c1f', '#2a1416', '#1c0d0f']} />
            </Path>
            <Path path={rug} style="stroke" strokeWidth={6} color="#5a2c30" opacity={0.8} />
            {/* the player's space (a keep-out, the lab's grey hatch) */}
            <Group clip={space}>
              <Path path={hatchPath()} style="stroke" strokeWidth={4} color={GREY} opacity={0.45} />
            </Group>
            <Path path={space} style="stroke" strokeWidth={4} color={GREY} opacity={0.7} />
            {/* cymbal stand feet and booms, under everything above them */}
            <Path path={booms.feet} style="stroke" strokeWidth={9} strokeCap="round" color="#7a7f8a" />
            <Path path={booms.p} style="stroke" strokeWidth={10} strokeCap="round" color="#5b5f69" />
            <ThroneArt hi={hi('throne')} />
            {drum('floor')}
            {drum('snare')}
            {OwnArt && isOwn('kick') ? <OwnArt view="top" variant={variant} /> : <KickFromAbove spec={KICK_22x18} u0={0} z={0} pedal={KIT.kick.pedal} />}
            {hi('kick') || (isOwn('kick') && !OwnArt) ? <Path path={rr(KIT.kick.hoop.u0 - 30, -KIT.kick.hoop.halfW - 30, KIT.kick.hoop.u1 - KIT.kick.hoop.u0 + 60, KIT.kick.hoop.halfW * 2 + 60, 30)} style="stroke" strokeWidth={9} color={AMBER} /> : null}
            {hi('pedal') ? <Path path={rr(KIT.kick.pedal.u0 - 24, -KIT.kick.pedal.halfW - 24, KIT.kick.pedal.u1 - KIT.kick.pedal.u0 + 48, KIT.kick.pedal.halfW * 2 + 48, 20)} style="stroke" strokeWidth={9} color={AMBER} /> : null}
            <TomMountPlan />
            {drum('tom1', isOwn('kick') ? 0.8 : 1, isOwn('kick'))}
            {drum('tom2', isOwn('kick') ? 0.8 : 1, isOwn('kick'))}
            <HiHatArt hi={hi('hihat')} />
            {(['crash1', 'crash2', 'ride'] as const).map((id) => (
              <CymbalPlan key={id} cx={KIT_CYMBALS[id].c.x} cz={KIT_CYMBALS[id].c.z} d={KIT_CYMBALS[id].d} tiltDeg={KIT_CYMBALS[id].tiltDeg} highlight={hi(id)} dim={hi(id) ? 0.85 : 0.36} />
            ))}
            {overlay}
            {stageWedges.map((wd) => (
              <WedgePlan key={wd.id} at={wd.p} faces={wd.faces} hi={hi(wd.id)} />
            ))}
            {/* Studio: the drummer's headphone mix (no wedges in a studio). */}
            {cue ? <CueMixPlan rig={cue} /> : null}
            {hi('room') ? <Path path={walls} style="stroke" strokeWidth={22} color={AMBER} opacity={0.8} /> : null}
            {hi('audience') ? <Path path={audience} style="stroke" strokeWidth={22} color={AMBER} strokeCap="round" opacity={0.85} /> : null}
          </Group>
        </Canvas>
      </Pressable>
      <StaticLabels labels={T.labels(uniq)} xf={xf} scale={textScale} w={w} h={h} clearOf={clearOfFoots(T.foots(foots), T.cables(cue ? cueCables(cue) : []))} />
    </View>
  );
}
