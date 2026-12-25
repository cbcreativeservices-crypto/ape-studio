/**
 * Page 3 — THE SETTING: WHERE IT SITS, for the bowed family (LESSON_JOURNEY
 * §6 stage 3, §8). The lesson's own page (LessonArt.pages.setting): the
 * drum page's kit plan does not fit a string player.
 *
 *   AROUND THE PLAYER (rack)  a plan from above at the real scale: the
 *                             player and the instrument (the lesson's own
 *                             art), the bow's sweep hatched, and the
 *                             neighbours as illustrated objects — other
 *                             string players (the same family's art), a
 *                             music stand, a piano, a drum kit (Lab 1's
 *                             shared kit). Tap one, or step through ITEM.
 *   STAGE AND STUDIO (rack)   the same plan on a STAGE (the lesson's own
 *                             monitors — the ones the Studio-or-live page
 *                             uses — and the audience side) or in a STUDIO
 *                             (the room; a main pair for an ensemble).
 *   BEFORE ANY MIC (read)     ask the player; hear it unamplified; hearing;
 *                             then the three checks.
 * Positions are a typical layout (internal `prov`; nothing tagged on screen).
 * Credit: the three checks.
 */
import { useMemo, useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { Canvas, DashPathEffect, FillType, Group, LinearGradient, Path, Skia, vec } from '@shopify/react-native-skia';
import { Wedge2WayTop } from '../wedge2Way';
import { useStageTextScale } from '../../../../rack/stageAspect';
import type { BezelItem, DockParam } from '../../../../rack/rackTypes';
import { tapsWhenFew } from '../../../engine/rack/fewStops.ts';
import type { SettingItem, ViewBox, Wedge } from '../../../engine/model/types.ts';
import { fitXform } from '../../../engine/geometry/frame.ts';
import { StaticLabels, type StaticLabel } from '../../../engine/scene/StaticLabels';
import { PageSteps, type MikingStep } from '../../../engine/steps';
import { Body, Card, Landing, Note, Point, ScenarioList } from '../../../engine/kit';
import type { PageProps } from '../../../pages/pageTypes';
import { CymbalPlan, DrumPlan, KickFromAbove, topTransform } from '../drums/DrumArt';
import { KICK_22x18 } from '../drums/drumSpec.ts';
import { KIT_CYMBALS, KIT_DRUMS } from '../kitPlanModel.ts';
import { hatchFor, pluckPath, sceneGroups, sweepPaths } from './BowedArt';
import { bowedSecond } from './bowedFigureV2';
import type { Posture } from './posture.ts';
import { KitTop } from '../kitScene/KitSceneArt';
import { Pianist } from '../piano/PianoArt';
import { CueMixPlan } from '../monitoring/CueMixPlan';
import { cueCables, cueLabels } from '../monitoring/cueMix.ts';
import { clearOfFoots, planTurn, labelPlaces, unionRect } from '../planFoot.ts';
import { PIANIST, bowedCue, bowedFoots, bowedPlayerRect, bowedShown, type BowedPlanLayout } from './bowedPlanModel.ts';
import { figureV2On } from '../figureV2/figureV2Config.ts';
import { castFor } from '../figureV2/cast';

/** (cast figures 2026-11-26) the pianist beside the bass (c06a/b) in the approved look: the plans' keys
 *  player (Ruth, 'plan.keys') — never the bassist (Mei) nor the drummer at the kit beside them. */
const PIANIST_V2 = figureV2On('familyBowed');
const PIANIST_WHO = castFor('plan.keys');

type SkPath = ReturnType<typeof Skia.Path.Make>;

/** One object on the plan (bowedPlanModel.ts, pure, so the plans' overlap
 *  test reads the same layout). */
export type { PlanObject } from './bowedPlanModel.ts';

/** The plan's layout (the player, the objects, the boxes, the studio's
 *  headphone mixers — bowedPlanModel.ts) and the page's words. */
export type BowedSettingConfig = BowedPlanLayout & {
  nearA11y: string;
  wideA11y: { stage: string; studio: string };
  nearLanding: string;
  nearIdle: string;
  stageIdle: string;
  studioIdle: string;
  before: readonly { title: string; text: string }[];
  hearing: string;
};

/* ── plan drawings ── */
const DEG = Math.PI / 180;
const make = () => Skia.Path.Make();

export function MusicStand() {
  const p = useMemo(() => {
    const desk = Skia.PathBuilder.Make();
    desk.addRRect(Skia.RRectXY(Skia.XYWHRect(-60, -250, 120, 500), 10, 10));
    const lip = Skia.PathBuilder.Make();
    lip.addRRect(Skia.RRectXY(Skia.XYWHRect(42, -250, 22, 500), 6, 6));
    const legs = Skia.PathBuilder.Make();
    for (let k = 0; k < 3; k++) {
      const a = (k * 2 * Math.PI) / 3 + Math.PI / 6;
      legs.moveTo(0, 0);
      legs.lineTo(Math.cos(a) * 260, Math.sin(a) * 260);
    }
    return { desk: desk.build(), lip: lip.build(), legs: legs.build() };
  }, []);
  return (
    <>
      <Path path={p.legs} style="stroke" strokeWidth={14} strokeCap="round" color="#0b0c0f" />
      <Path path={p.legs} style="stroke" strokeWidth={9} strokeCap="round" color="#4d515b" />
      <Path path={p.desk}>
        <LinearGradient start={vec(-60, -250)} end={vec(60, 250)} colors={['#3a3d45', '#1c1d22', '#0c0c0f']} />
      </Path>
      <Path path={p.lip} color="#26282e" />
      <Path path={p.desk} style="stroke" strokeWidth={4} color="#70747f" />
    </>
  );
}

/**
 * A grand piano from above, lid up on its long prop (art pass 2026-10-10:
 * was a stand-in — 36 evenly spaced black keys, an oval plate, no lid).
 * A ~2.1 m (7 ft) grand, 1.5 m wide; the same footprint as before: the
 * keyboard's front edge on x = 0, the keys out to x = −150, the case to
 * x = 2100; y across, 0 … 1500.
 *
 *   CASE      the straight SPINE on the bass side (y = 0, the pianist's
 *             left), the short tail, the BENTSIDE sweeping in an S from the
 *             tail to the treble cheek, the straight treble side to the
 *             keyboard; a rim of black lacquer.
 *   KEYBOARD  88 keys from A0 to C8: 52 naturals (23.5 mm each, 1.22 m) and
 *             36 sharps grouped in twos and threes, between two cheek
 *             blocks; the fallboard behind them.
 *   INSIDE    the spruce soundboard; the gilded cast-iron PLATE following
 *             the rim, its struts and lightening openings; the tuning-pin
 *             field at the front; the damper row; the strings — trebles
 *             running straight back, the bass section overstrung across
 *             them toward the tail.
 *   LID       raised on its long prop (~50°) about the spine hinge: from
 *             above it covers the case's bass half (the case outline
 *             foreshortened across, cos 50°), drawn translucent so the
 *             inside still reads; the prop from the bentside rim to it.
 * Drawn, not traced; no maker's design or name.
 */
export function GrandPiano() {
  const p = useMemo(() => {
    const L = 2100;
    const Wd = 1500;
    // The case outline (one side to the other, clockwise from the front
    // bass corner).
    const outline = (sy = 1) => {
      const c = Skia.PathBuilder.Make();
      c.moveTo(0, 0);
      c.lineTo(L * 0.95, 0);
      c.cubicTo(L * 1.0, 0, L * 1.012, Wd * 0.17 * sy, L * 0.975, Wd * 0.29 * sy);
      c.cubicTo(L * 0.93, Wd * 0.41 * sy, L * 0.8, Wd * 0.47 * sy, L * 0.66, Wd * 0.58 * sy);
      c.cubicTo(L * 0.53, Wd * 0.69 * sy, L * 0.48, Wd * sy, L * 0.31, Wd * sy);
      c.lineTo(0, Wd * sy);
      c.close();
      return c.build();
    };
    const caseP = outline();
    // The bentside's x at y (inside the rim), for the strings' far ends.
    const rimX = (y: number) => {
      const k: [number, number][] = [[0, 0.95], [0.17, 0.995], [0.29, 0.975], [0.41, 0.9], [0.58, 0.66], [0.75, 0.5], [0.9, 0.4], [1, 0.31]];
      const t = y / Wd;
      for (let i = 0; i < k.length - 1; i++) if (t <= k[i + 1][0]) return L * (k[i][1] + ((k[i + 1][1] - k[i][1]) * (t - k[i][0])) / (k[i + 1][0] - k[i][0]));
      return L * 0.31;
    };
    // The soundboard: the case less a 45 mm rim.
    const board = Skia.PathBuilder.Make();
    board.moveTo(60, 45);
    board.lineTo(L * 0.94, 45);
    board.cubicTo(L * 0.975, 45, L * 0.985, Wd * 0.17, L * 0.955, Wd * 0.28);
    board.cubicTo(L * 0.915, Wd * 0.39, L * 0.79, Wd * 0.445, L * 0.65, Wd * 0.555);
    board.cubicTo(L * 0.525, Wd * 0.66, L * 0.475, Wd - 45, L * 0.31, Wd - 45);
    board.lineTo(60, Wd - 45);
    board.close();
    // The plate: just inside the board, from the pin block back; its
    // openings over the soundboard (even-odd), between the struts.
    const plate = Skia.PathBuilder.Make();
    plate.addPath(board.build());
    const holes: [number, number, number, number][] = [
      [0.3, 0.22, 0.2, 0.15],
      [0.55, 0.2, 0.16, 0.12],
      [0.78, 0.17, 0.1, 0.09],
      [0.32, 0.6, 0.13, 0.17],
      [0.5, 0.48, 0.07, 0.07],
    ];
    for (const [cx, cy, rx, ry] of holes) plate.addOval(Skia.XYWHRect(L * (cx - rx / 2), Wd * (cy - ry / 2), L * rx, Wd * ry), false, 1);
    plate.setFillType(FillType.EvenOdd);
    // The tuning-pin field across the front (a strip of pins on the plate's
    // pin-block flange).
    const pins = Skia.PathBuilder.Make();
    for (let i = 0; i < 70; i++) {
      const y = 80 + (i * (Wd - 160)) / 69;
      pins.addCircle(140 + (i % 2) * 18, y, 4.5);
    }
    // The dampers: a row of felt blocks over the strings behind the pins
    // (none on the top treble).
    const dampers = Skia.PathBuilder.Make();
    for (let i = 0; i < 46; i++) {
      const y = 90 + (i * (Wd * 0.8 - 90)) / 45;
      dampers.addRRect(Skia.RRectXY(Skia.XYWHRect(255, y - 9, 34, 18), 3, 3));
    }
    // The strings: trebles straight back to the hitch pins inside the
    // bentside; the bass section overstrung, fanned across toward the tail.
    const treble = Skia.PathBuilder.Make();
    for (let i = 0; i < 44; i++) {
      const y = Wd * 0.3 + (i * (Wd * 0.68 - 80)) / 43;
      treble.moveTo(170, y);
      treble.lineTo(rimX(y) - 95, y);
    }
    const bass = Skia.PathBuilder.Make();
    for (let i = 0; i < 16; i++) {
      const y0 = 75 + i * 22;
      bass.moveTo(170, y0);
      bass.lineTo(L * 0.9 - i * 12, Wd * 0.08 + i * 26);
    }
    // The bass bridge and the long (treble) bridge on the soundboard.
    const bridges = Skia.PathBuilder.Make();
    bridges.moveTo(L * 0.86, Wd * 0.08);
    bridges.cubicTo(L * 0.88, Wd * 0.2, L * 0.86, Wd * 0.33, L * 0.82, Wd * 0.4);
    bridges.moveTo(L * 0.74, Wd * 0.3);
    bridges.cubicTo(L * 0.6, Wd * 0.5, L * 0.45, Wd * 0.75, L * 0.27, Wd * 0.95);
    // The keyboard: 52 naturals from A0, 36 sharps (none after B or E).
    const NAT = 23.5;
    const y0 = (Wd - 52 * NAT) / 2;
    const naturals = Skia.PathBuilder.Make();
    const sharps = Skia.PathBuilder.Make();
    const names = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
    for (let i = 0; i < 52; i++) {
      naturals.addRect(Skia.XYWHRect(-150, y0 + i * NAT + 0.6, 150, NAT - 1.2));
      const n = names[i % 7];
      if (i < 51 && n !== 'B' && n !== 'E') sharps.addRRect(Skia.RRectXY(Skia.XYWHRect(-150, y0 + (i + 1) * NAT - 6.8, 95, 13.6), 2, 2));
    }
    const cheeks = Skia.PathBuilder.Make();
    cheeks.addRRect(Skia.RRectXY(Skia.XYWHRect(-160, 0, 170, y0 - 4), 10, 10));
    cheeks.addRRect(Skia.RRectXY(Skia.XYWHRect(-160, y0 + 52 * NAT + 4, 170, Wd - (y0 + 52 * NAT) - 4), 10, 10));
    const fallboard = Skia.PathBuilder.Make();
    fallboard.addRect(Skia.XYWHRect(0, y0 - 4, 60, 52 * NAT + 8));
    // The lid at ~50° on its long prop, hinged on the spine (y = 0): its
    // outline foreshortened across by cos 50°.
    const lid = outline(Math.cos(50 * DEG));
    const prop = Skia.PathBuilder.Make();
    prop.moveTo(L * 0.6, Wd * 0.64);
    prop.lineTo(L * 0.62, Wd * 0.52);
    return { caseP, board: board.build(), plate: plate.build(), pins: pins.build(), dampers: dampers.build(), treble: treble.build(), bass: bass.build(), bridges: bridges.build(), naturals: naturals.build(), sharps: sharps.build(), cheeks: cheeks.build(), fallboard: fallboard.build(), lid, prop: prop.build(), L, Wd };
  }, []);
  return (
    <>
      <Path path={p.caseP} color="#000" opacity={0.5} transform={[{ translateX: 18 }, { translateY: 24 }]} />
      <Path path={p.caseP}>
        <LinearGradient start={vec(0, 0)} end={vec(p.L, p.Wd)} colors={['#3d3f46', '#17181c', '#060607']} />
      </Path>
      <Path path={p.board}>
        <LinearGradient start={vec(0, 0)} end={vec(p.L, p.Wd)} colors={['#e9cf98', '#d2b075', '#a9864d']} />
      </Path>
      <Path path={p.bridges} style="stroke" strokeWidth={22} strokeCap="round" color="#7a4f26" />
      <Path path={p.plate}>
        <LinearGradient start={vec(0, 0)} end={vec(p.L, p.Wd)} colors={['#f2d48a', '#c9a24a', '#8f6c22']} />
      </Path>
      <Path path={p.plate} style="stroke" strokeWidth={5} color="#6d521c" opacity={0.8} />
      <Path path={p.treble} style="stroke" strokeWidth={2.4} color="#e4e8ef" opacity={0.85} />
      <Path path={p.bass} style="stroke" strokeWidth={5} color="#c9884a" opacity={0.95} />
      <Path path={p.pins} color="#d9dce3" />
      <Path path={p.dampers} color="#1a1a1d" />
      <Path path={p.caseP} style="stroke" strokeWidth={10} color="#7d818c" opacity={0.7} />
      <Path path={p.fallboard} color="#0b0b0d" />
      <Path path={p.cheeks}>
        <LinearGradient start={vec(-160, 0)} end={vec(10, 200)} colors={['#3d3f46', '#111214']} />
      </Path>
      <Path path={p.naturals} color="#efece4" />
      <Path path={p.sharps} color="#0e0e10" />
      <Path path={p.lid} color="#0a0a0c" opacity={0.42} />
      <Path path={p.lid} style="stroke" strokeWidth={8} color="#9aa0ab" opacity={0.75}>
        <DashPathEffect intervals={[40, 26]} />
      </Path>
      <Path path={p.prop} style="stroke" strokeWidth={16} strokeCap="round" color="#2a2c32" />
    </>
  );
}

/** A main stereo pair on a tall stand, from above: tripod, bar, two mics. */
export function MainPair() {
  const p = useMemo(() => {
    const legs = Skia.PathBuilder.Make();
    for (let k = 0; k < 3; k++) {
      const a = (k * 2 * Math.PI) / 3 + Math.PI / 6;
      legs.moveTo(0, 0);
      legs.lineTo(Math.cos(a) * 300, Math.sin(a) * 300);
    }
    const bar = Skia.PathBuilder.Make();
    bar.moveTo(0, -140);
    bar.lineTo(0, 140);
    const mics = Skia.PathBuilder.Make();
    for (const s of [-1, 1]) {
      mics.moveTo(-20, s * 120);
      mics.lineTo(-20 - 130 * Math.cos(45 * DEG), s * (120 + 130 * Math.sin(45 * DEG)));
    }
    return { legs: legs.build(), bar: bar.build(), mics: mics.build() };
  }, []);
  return (
    <>
      <Path path={p.legs} style="stroke" strokeWidth={14} strokeCap="round" color="#0b0c0f" />
      <Path path={p.legs} style="stroke" strokeWidth={9} strokeCap="round" color="#4d515b" />
      <Path path={p.bar} style="stroke" strokeWidth={16} strokeCap="round" color="#2a2c32" />
      <Path path={p.mics} style="stroke" strokeWidth={26} strokeCap="round" color="#0b0c0f" />
      <Path path={p.mics} style="stroke" strokeWidth={20} strokeCap="round" color="#b9bec8" />
    </>
  );
}

/** Lab 1's shared kit (drum family art), placed by its kick's batter centre. */
export function Kit() {
  return (
    <Group opacity={0.85}>
      <KickFromAbove spec={KICK_22x18} u0={0} z={0} />
      {(['snare', 'tom1', 'tom2', 'floor'] as const).map((id) => (
        <Group key={id} transform={topTransform(KIT_DRUMS[id])}>
          <DrumPlan drum={KIT_DRUMS[id]} />
        </Group>
      ))}
      {(['hihat', 'crash1', 'crash2', 'ride'] as const).map((id) => (
        <CymbalPlan key={id} cx={KIT_CYMBALS[id].c.x} cz={KIT_CYMBALS[id].c.z} d={KIT_CYMBALS[id].d} tiltDeg={KIT_CYMBALS[id].tiltDeg} dim={0.6} />
      ))}
    </Group>
  );
}

/** A 2-way floor wedge from above, at true size (shared/wedge2Way.tsx):
 *  its sloped baffle — woofer and horn behind the grille — facing `faces`,
 *  the flat top panel and rear input at the back. */
export function WedgeTop({ at, faces }: { at: { x: number; z: number }; faces: { x: number; z: number } }) {
  const ang = Math.atan2(faces.z, faces.x);
  return (
    <Group transform={[{ translateX: at.x }, { translateY: at.z }, { rotate: ang }]}>
      <Wedge2WayTop />
    </Group>
  );
}

/** A string player and instrument from above (the family's own art). */
function BowedTop({ P, dim, bow = true, second = false }: { P: Posture; dim: number; bow?: boolean; /** a neighbor playing the lesson's own instrument: another person */ second?: boolean }) {
  const groups = useMemo(() => sceneGroups(P, 'top', { bow, ...(second ? { who: bowedSecond() } : {}) }), [P, bow, second]);
  return (
    <Group opacity={dim}>
      {groups.map((g) => (
        <Group key={g.key}>
          {g.items.map((it, i) =>
            it.node ? (
              <Group key={i}>{it.node}</Group>
            ) : typeof it.fill === 'object' ? (
              <Path key={i} path={it.path}>
                <LinearGradient start={vec(it.box.u0, it.box.v0)} end={vec(it.box.u1, it.box.v1)} colors={it.fill.colors} positions={it.fill.positions} />
              </Path>
            ) : it.fill ? (
              <Path key={i} path={it.path} color={it.fill} />
            ) : it.stroke ? (
              <Path key={i} path={it.path} style="stroke" strokeWidth={it.stroke.w} color={it.stroke.color} opacity={it.stroke.opacity ?? 1} />
            ) : null,
          )}
        </Group>
      ))}
    </Group>
  );
}

export function BowedPlan({ w, h, cfg, box, scene, wedges, items, highlight, onTap, accessibilityLabel }: { w: number; h: number; cfg: BowedSettingConfig; box: ViewBox; scene: 'kit' | 'stage' | 'studio'; wedges: readonly Wedge[]; items: readonly SettingItem[]; highlight: string | null; onTap: (id: string) => void; accessibilityLabel: string }) {
  const textScale = useStageTextScale();
  // DOWNSTAGE = BOTTOM (owner 2026-10-16): the stage is drawn turned, the audience below.
  const T = useMemo(() => planTurn(scene === 'stage'), [scene]);
  const xf = useMemo(() => fitXform('top', T.rect(box), w, h, 6), [w, h, box, T]);
  const self = cfg.P;
  const sweep = useMemo(() => (cfg.hands === 'pluck' ? pluckPath(self, 'top') : sweepPaths(self, 'top').bow), [self, cfg.hands]);
  const hatch = useMemo(() => hatchFor(box), [box]);
  const shown = bowedShown(cfg, scene);
  const floor = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    p.addRect(Skia.XYWHRect(box.u0, box.v0, box.u1 - box.u0, box.v1 - box.v0));
    return p.build();
  }, [box]);
  const room = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    p.addRect(Skia.XYWHRect(box.u0 + 60, box.v0 + 60, box.u1 - box.u0 - 120, box.v1 - box.v0 - 120));
    return p.build();
  }, [box]);
  const sel = cfg.objects.find((o) => o.id === highlight) ?? null;
  const selItem = items.find((i) => i.id === highlight);
  // The audience is no object on the plan: its item lights the stage edge and its name.
  const audienceLit = highlight === 'audience';
  // Collision pass 2026-10-15: every word keeps clear of every object (the
  // plan's footprints, bowedPlanModel); a name with no clear spot beside its
  // object moves to free space with a leader back to it. The lesson's own
  // player is named first, so it is never the one left out. STUDIO: each
  // player's headphone mixer, fed from the CONTROL ROOM (no wedges).
  const foots = useMemo(() => bowedFoots(cfg, scene, wedges), [cfg, scene, wedges]);
  const cue = useMemo(() => (scene === 'studio' ? bowedCue(cfg) : null), [cfg, scene]);
  const s = xf.s / textScale;
  const nameAt = (id: string, r: { u0: number; u1: number; v0: number; v1: number }, text: string, short: string | undefined, point: { u: number; v: number }, tone: StaticLabel['tone']): StaticLabel => {
    const [first, ...alts] = T.places(r, s);
    return { id, text, ...(short ? { short } : {}), u: first.u, v: first.v, align: first.align, alts, point, tone };
  };
  const selfRect = bowedPlayerRect(self, cfg.hands !== 'pluck');
  const labels: StaticLabel[] = [nameAt('player', selfRect, 'THE PLAYER', undefined, { u: self.player.pelvis.x, v: self.player.pelvis.z }, 'amber')];
  for (const o of shown) {
    if (o.kind === 'self') continue;
    const own = foots.filter((f) => f.id === o.id || f.group === o.id);
    const r = own.length ? unionRect(own) : { u0: o.at.x - o.r, u1: o.at.x + o.r, v0: o.at.z - o.r, v1: o.at.z + o.r };
    labels.push(nameAt(o.id, r, o.label.toUpperCase(), o.short?.toUpperCase(), { u: o.at.x, v: o.at.z }, highlight === o.id ? undefined : 'muted'));
  }
  // beyond the deck's dashed edge, centred under the plan (turned: the bottom edge)
  if (scene === 'stage') labels.push({ id: 'aud', text: 'AUDIENCE · PA ↓', short: 'AUDIENCE ↓', u: box.u1 - 110, v: (box.v0 + box.v1) / 2, align: 'center', tone: audienceLit ? 'amber' : 'muted', point: { u: box.u1 - 110, v: (box.v0 + box.v1) / 2 } });
  if (scene === 'studio') labels.push({ id: 'room', text: 'THE ROOM', u: box.u0 + 160, v: box.v1 - 160, align: 'left', point: { u: box.u0 + 160, v: box.v1 - 200 }, tone: 'muted' });
  if (cue) labels.push(...cueLabels(cue, undefined, ['self']).map((l) => ({ ...l, tone: 'illustrative' as const })));
  const tap = (u: number, v: number) => {
    let best: { id: string; d: number } | null = null;
    for (const o of shown) {
      const d = Math.hypot(u - o.at.x, v - o.at.z) - o.r;
      if (d < 60 && (!best || d < best.d)) best = { id: o.id, d };
    }
    for (const wd of wedges) {
      if (scene !== 'stage') continue;
      const d = Math.hypot(u - wd.p.x, v - wd.p.z) - 300;
      if (d < 60 && (!best || d < best.d)) best = { id: wd.id, d };
    }
    if (best) onTap(best.id);
  };
  const ring = (() => {
    const at = sel ? sel.at : wedges.find((x) => x.id === highlight)?.p;
    const r = sel ? sel.r : 330;
    if (!at) return null;
    const p = Skia.PathBuilder.Make();
    p.addCircle(at.x, 'z' in at ? at.z : 0, r + 40);
    return p.build();
  })();
  return (
    <View style={{ width: w, height: h }}>
      <Pressable onPress={(e) => {
        const q = T.unPt({ u: (e.nativeEvent.locationX - xf.ox) / xf.s, v: (e.nativeEvent.locationY - xf.oy) / xf.s });
        tap(q.u, q.v);
      }} accessible={false} style={{ width: w, height: h }}>
      <Canvas style={{ width: w, height: h }} accessible accessibilityRole="image" accessibilityLabel={`${accessibilityLabel}${selItem ? ` Highlighted: ${selItem.label}.` : ''}`}>
        <Group transform={[{ translateX: xf.ox }, { translateY: xf.oy }, { scale: xf.s }, { rotate: T.rotate }]}>
          <Path path={floor}>
            <LinearGradient start={vec(box.u0, box.v0)} end={vec(box.u1, box.v1)} colors={scene === 'studio' ? ['#2a2420', '#1a1613'] : ['#1d1e22', '#121316']} />
          </Path>
          {scene === 'studio' ? <Path path={room} style="stroke" strokeWidth={60} color="#3a332c" opacity={0.9} /> : null}
          {scene === 'stage' ? <Path path={(() => { const p = Skia.PathBuilder.Make(); p.moveTo(box.u1 - 220, box.v0); p.lineTo(box.u1 - 220, box.v1); return p.build(); })()} style="stroke" strokeWidth={audienceLit ? 34 : 10} color="#ffc64d" opacity={audienceLit ? 1 : 0.35}><DashPathEffect intervals={[60, 40]} /></Path> : null}
          {shown.map((o) => (
            <Group key={o.id} transform={[{ translateX: o.at.x }, { translateY: o.at.z }, { rotate: (o.yaw ?? 0) * DEG }]}>
              {o.kind === 'stand' ? (
                <MusicStand />
              ) : o.kind === 'piano' ? (
                <>
                  <GrandPiano />
                  {/* the pianist on the bench, at the keyboard's middle */}
                  <Group transform={[{ translateY: PIANIST.y }]}>
                    <Pianist view="top" xKey={PIANIST.xKey} pedalX={PIANIST.pedalX} dim={0.8} v2={PIANIST_V2} who={PIANIST_WHO} />
                  </Group>
                </>
              ) : o.kind === 'kit' ? (
                // the shared five-piece kit with its drummer on the throne
                <Group opacity={0.85}>
                  <KitTop keepOuts={false} />
                </Group>
              ) : o.kind === 'pair' ? (
                <MainPair />
              ) : o.kind === 'bowed' && o.posture ? (
                <BowedTop P={o.posture} dim={0.72} second={o.posture.spec.id === self.spec.id} />
              ) : null}
            </Group>
          ))}
          {scene === 'stage' ? wedges.filter((x) => x.glyph !== 'none').map((x) => <WedgeTop key={x.id} at={{ x: x.p.x, z: x.p.z }} faces={{ x: x.faces.x, z: x.faces.z }} />) : null}
          <BowedTop P={self} dim={1} bow={cfg.hands !== 'pluck'} />
          <Group clip={sweep}>
            <Path path={hatch} style="stroke" strokeWidth={2} color="#8a8f9c" opacity={0.5} />
          </Group>
          <Path path={sweep} style="stroke" strokeWidth={2.5} color="#8a8f9c" opacity={0.75} />
          {cue ? <CueMixPlan rig={cue} /> : null}
          {ring ? <Path path={ring} style="stroke" strokeWidth={14} color="#ffc64d" opacity={0.9} /> : null}
        </Group>
      </Canvas>
      </Pressable>
      <StaticLabels labels={T.labels(labels)} xf={xf} scale={textScale} w={w} h={h} clearOf={clearOfFoots(T.foots(foots), T.cables(cue ? cueCables(cue) : []))} />
    </View>
  );
}

export function makeBowedSettingPage(cfg: BowedSettingConfig): (p: PageProps) => ReactNode {
  return function BowedSetting({ lesson, answers, onAnswered }: PageProps) {
    const items = lesson.setting.items;
    const nearItems = items.filter((i) => i.scene === 'all' || i.scene === 'kit');
    const [nearSel, setNearSel] = useState<string | null>(null);
    const [where, setWhere] = useState<'stage' | 'studio'>('stage');
    const [wideSel, setWideSel] = useState<string | null>(null);
    const wideItems = items.filter((i) => i.scene === where || i.scene === 'all');
    const byId = (id: string | null): SettingItem | undefined => items.find((i) => i.id === id);
    const pickNear = (id: string) => {
      if (!nearItems.some((i) => i.id === id)) return;
      setNearSel(id);
    };
    const pickWide = (id: string) => {
      if (wideItems.some((i) => i.id === id)) setWideSel(id);
    };
    const fader = (list: readonly SettingItem[], sel: string | null, pick: (id: string) => void): DockParam => {
      const idx = Math.max(0, list.findIndex((i) => i.id === sel));
      return tapsWhenFew(
        {
          kind: 'fader',
          id: 'item',
          label: 'ITEM',
          value: list.length > 1 ? idx / (list.length - 1) : 0,
          onChange: (v) => {
            const it = list[Math.round(v * (list.length - 1))];
            if (it) pick(it.id);
          },
          format: () => (sel ? `${byId(sel)?.short ?? sel} · ${byId(sel)?.tag ?? ''}` : `step through the ${list.length} items`),
          formatShort: () => (sel ? (byId(sel)?.short ?? sel).slice(0, 9) : 'PICK'),
        },
        list.length,
        list.findIndex((q) => q.id === sel),
        (i) => list[i].short,
        (i) => pick(list[i].id),
      );
    };
    const bezel = (sel: SettingItem | undefined, extra?: BezelItem): BezelItem[] => [
      { k: 'ITEM', v: sel ? sel.short : 'TAP ONE', flex: 1.4 },
      { k: `FOR THE ${lesson.noun.one.toUpperCase()} MIC`, v: sel ? sel.tag : '—', flex: 1.5 },
      ...(extra ? [extra] : []),
    ];
    const card = (it: SettingItem | undefined, prompt: string) =>
      it ? (
        <Card>
          <Point title={it.label.toUpperCase()}>{it.note}</Point>
        </Card>
      ) : (
        <Note>{prompt}</Note>
      );
    const nearSelItem = byId(nearSel);
    const wideSelItem = byId(wideSel);
    const steps: MikingStep[] = [
      {
        key: 'near',
        title: 'Around the player',
        kind: 'LEARN',
        layout: 'rack',
        rack: {
          render: (w, h) => <BowedPlan w={w} h={h} cfg={cfg} box={cfg.near} scene="kit" wedges={lesson.live.wedges} items={items} highlight={nearSel} onTap={pickNear} accessibilityLabel={cfg.nearA11y} />,
          badge: cfg.hands === 'pluck' ? 'From above · a typical layout · gray hatch = the plucking hand’s path' : 'From above · a typical layout · gray hatch = the bow’s sweep',
          bezel: bezel(nearSelItem),
          params: [fader(nearItems, nearSel, pickNear)],
          initialParam: 'item',
        },
        well: (
          <>
            <Landing looking="Plan · from above · the audience to the right" prompt={cfg.nearLanding} />
            {card(nearSelItem, cfg.nearIdle)}
          </>
        ),
      },
      {
        key: 'stage',
        title: 'Stage and studio',
        kind: 'LEARN',
        layout: 'rack',
        rack: {
          render: (w, h) => <BowedPlan w={w} h={h} cfg={cfg} box={cfg.wide} scene={where} wedges={lesson.live.wedges} items={items} highlight={wideSel} onTap={pickWide} accessibilityLabel={where === 'stage' ? cfg.wideA11y.stage : `${cfg.wideA11y.studio} Each player has a personal headphone mixer beside them, fed from the control room.`} />,
          badge: where === 'stage' ? 'From above · monitors where a stage often puts them · audience below' : 'From above · a typical studio room',
          bezel: bezel(wideSelItem, { k: 'WHERE', v: where === 'stage' ? 'LIVE' : 'STUDIO', flex: 1 }),
          params: [
            fader(wideItems, wideSel, pickWide),
            {
              kind: 'options',
              id: 'where',
              label: where === 'stage' ? 'STAGE' : 'STUDIO',
              valueLabel: where === 'stage' ? 'LIVE' : 'STUDIO',
              selectedId: where,
              onSelect: (id) => {
                setWhere(id as 'stage' | 'studio');
                setWideSel(null);
              },
              sticky: true,
              options: [
                { id: 'stage', label: 'ON A STAGE (LIVE)', blurb: lesson.setting.stage },
                { id: 'studio', label: 'IN A STUDIO', blurb: lesson.setting.studio },
              ],
            },
          ],
          initialParam: 'item',
        },
        well: (
          <>
            <Landing looking={where === 'stage' ? 'Plan · on a stage' : 'Plan · in a studio'} prompt="Switch between STAGE and STUDIO, and tap what is new around the player." />
            <Body>{where === 'stage' ? lesson.setting.stage : lesson.setting.studio}</Body>
            {card(wideSelItem, where === 'stage' ? cfg.stageIdle : cfg.studioIdle)}
          </>
        ),
      },
      {
        key: 'before',
        title: 'Before any mic',
        kind: 'CHECK',
        layout: 'read',
        body: (
          <>
            <Card>
              {cfg.before.map((b) => (
                <Point key={b.title} title={b.title}>
                  {b.text}
                </Point>
              ))}
            </Card>
            <Note tone="warn">{cfg.hearing}</Note>
            <ScenarioList items={lesson.scenarios.filter((s) => s.page === 'setting')} answers={answers} onAnswered={onAnswered} />
          </>
        ),
      },
    ];
    return <PageSteps steps={steps} />;
  };
}

export type { SkPath };
