/**
 * SMALL-PERCUSSION FAMILY — the PLAYER, drawn: the standing body from the
 * side (camera on the player's right) and from above, and an ARM (shoulder →
 * elbow → wrist: a T-shirt sleeve over the upper arm, then skin), drawn from
 * the 3-D arm points in geom.ts so the picture and the keep-outs agree. The
 * hand itself is Hand.tsx. Proportions are ILLUSTRATIVE (proposal §A), lit
 * from the upper left. Paths are built once (useMemo); nothing moves (D8).
 */
import { useMemo } from 'react';
import { BlurMask, Group, LinearGradient, Path, PathOp, Skia, vec } from '@shopify/react-native-skia';
import { smoothPathD, type Pt } from './hands.ts';
import { SKIN, SKIN_RIM, SLEEVE, SLEEVE_RIM } from './Hand';
import { PLAYER } from './geom.ts';
import { armPath, BARE_ARM, FigureHead, headAbove, headProfile } from '../players/PlayerFigure';
import { pt } from '../players/playerPose';
import { figureV2On } from '../figureV2/figureV2Config.ts';
import { Arm2DV2, PlayerSideV2SP, PlayerTopV2SP } from './smallPercV2';

/** (figure roll-out wave 5) the small-percussion player in the approved look. */
const SP_V2 = figureV2On('familySmallPerc');

const fromD = (d: string) => Skia.Path.MakeFromSVGString(d) ?? Skia.Path.Make();
const TROUSER = ['#3a3f4a', '#23272f', '#14161b'];
/** The shirt's light, one gradient per view (start x, y, end x, y): the torso
 *  and the sleeves share it, so a sleeve flows out of the shirt body as one
 *  garment, never a separately shaded tube butted against it (owner
 *  2026-10-15). Side: across the body from the back's top to the chest's
 *  foot; top: across the shoulders. */
const SIDE_CLOTH = [PLAYER.backX, -1460, PLAYER.chestX, -940] as const;
const TOP_CLOTH = [PLAYER.shoulderX - 130, -250, PLAYER.shoulderX + 120, 250] as const;

/** The shirt's body in profile (the standing player from the right, facing
 *  +x): the garment a sleeve flows out of (Arm2D softens its own edge over it). */
const SIDE_TORSO: Pt[] = [
  [-300, -1455],
  [-262, -1385],
  [-246, -1290],
  [-252, -1170],
  [-266, -1040],
  [-272, -940],
  [-468, -930],
  [-452, -1080],
  [-462, -1250],
  [-470, -1360],
  [-420, -1455],
];

/** The standing player seen from the right: legs, torso, neck, head. The
 *  near (right) arm is drawn separately (Arm2D), over the torso. */
export function PlayerSide({ opacity = 1 }: { opacity?: number }) {
  // (figure roll-out wave 5: the player in the approved look)
  return SP_V2 ? <PlayerSideV2SP opacity={opacity} /> : <PlayerSideOld opacity={opacity} />;
}
/** The look before the roll-out (its own component: hooks never follow a return). */
function PlayerSideOld({ opacity = 1 }: { opacity?: number }) {
  const g = useMemo(() => {
    const H = (h: number) => -h;
    const torso = SIDE_TORSO;
    const legs: Pt[] = [
      [-282, H(960)],
      [-290, H(520)],
      [-300, H(70)],
      [-226, H(28)],
      [-222, H(4)],
      [-420, H(4)],
      [-424, H(70)],
      [-440, H(520)],
      [-462, H(960)],
    ];
    return {
      torso: fromD(smoothPathD(torso)),
      legs: fromD(smoothPathD(legs)),
      // The head and neck: the figure's own skin silhouette in profile,
      // facing +x, the neck down into the collar (head fix 2026-10-08 — a head
      // ON A BODY is PlayerFigure's FigureHead, never an oval with hair).
      // Head centre at 1606 (figure review 2026-10-08: at 1632 the neck showed
      // ~120 mm between jaw and collar, a stretched neck).
      head: headProfile(pt(-346, H(1606)), 108, H(1440), 1).fill,
      belt: fromD(smoothPathD([[-272, H(952)], [-468, H(944)]], false)),
    };
  }, []);
  return (
    <Group opacity={opacity}>
      <Path path={g.legs}>
        <LinearGradient start={vec(PLAYER.backX, -900)} end={vec(PLAYER.chestX, 0)} colors={TROUSER} />
      </Path>
      <Path path={g.legs} style="stroke" strokeWidth={2.2} color="#0b0c0f" />
      <FigureHead fill={g.head} />
      <Path path={g.torso}>
        <LinearGradient start={vec(SIDE_CLOTH[0], SIDE_CLOTH[1])} end={vec(SIDE_CLOTH[2], SIDE_CLOTH[3])} colors={SLEEVE} />
      </Path>
      <Path path={g.torso} style="stroke" strokeWidth={2.4} color={SLEEVE_RIM} />
      <Path path={g.belt} style="stroke" strokeWidth={14} strokeCap="round" color="#17181c" />
    </Group>
  );
}

/** The standing player from above: shoulders and the head — the figure's own
 *  skin silhouette from above (head fix 2026-10-08), facing +x. */
/**
 * The shoulders from above (figure pass 2, 2026-10-15; owner: "plug-in
 * limbs", the shoulders read as a pill): the house shoulders from above
 * (PlayerFigure buildAbove) turned to face +x — a ROUNDED RECTANGLE ≈ 456 mm
 * across the deltoids, ≈ 236 mm deep: the back nearly flat across the
 * shoulder blades, the trapezius falling to each rounded deltoid, the chest a
 * little fuller than the back. A standing player from above shows NO feet
 * (owner D68). Arm2D softens a sleeve's edge over it.
 */
const TOP_SHOULDERS: Pt[] = ((x: number): Pt[] => [
  [x - 112, 0], // the upper back, behind the neck
  [x - 108, 118],
  [x - 88, 178],
  [x - 50, 222],
  [x + 4, 228], // the deltoid
  [x + 52, 218],
  [x + 84, 174],
  [x + 116, 90], // the chest
  [x + 124, 0],
  [x + 116, -90],
  [x + 84, -174],
  [x + 52, -218],
  [x + 4, -228],
  [x - 50, -222],
  [x - 88, -178],
  [x - 108, -118],
])(PLAYER.shoulderX);

export function PlayerTop({ opacity = 1 }: { opacity?: number }) {
  return SP_V2 ? <PlayerTopV2SP opacity={opacity} /> : <PlayerTopOld opacity={opacity} />;
}
function PlayerTopOld({ opacity = 1 }: { opacity?: number }) {
  const g = useMemo(() => {
    const sh = TOP_SHOULDERS;
    return {
      sh: fromD(smoothPathD(sh)),
      shadow: fromD(smoothPathD(sh.map((p) => [p[0] + 18, p[1] + 26] as Pt))),
      head: headAbove(pt(0, 0), 100).fill,
    };
  }, []);
  return (
    <Group opacity={opacity}>
      <Path path={g.shadow} color="#000" opacity={0.45}>
        <BlurMask blur={16} style="normal" />
      </Path>
      <Path path={g.sh}>
        <LinearGradient start={vec(TOP_CLOTH[0], TOP_CLOTH[1])} end={vec(TOP_CLOTH[2], TOP_CLOTH[3])} colors={SLEEVE} />
      </Path>
      <Path path={g.sh} style="stroke" strokeWidth={2.4} color={SLEEVE_RIM} />
      <Group transform={[{ translateX: PLAYER.shoulderX + 4 }, { rotate: -Math.PI / 2 }]}>
        <FigureHead fill={g.head} />
      </Group>
    </Group>
  );
}

/**
 * An arm in a view: the upper arm in a T-shirt sleeve (shoulder → most of the
 * way to the elbow), then skin to the wrist, tapering. Points in view mm.
 *
 * Figure polish 2026-10-10 (owner: "high-end drawings … my peers are my
 * critics"; the sleeve was a pill — a tube with a round cap over the
 * shoulder and a round end over the arm): the sleeve is now cut like a
 * T-shirt's — a cap that rounds over the DELTOID (≈ 110 mm deep over the
 * joint, tapering to the arm), an open hem cut square across the arm ≈ 72 %
 * of the way to the elbow; the upper arm leaves the hem narrower than it,
 * the elbow ≈ 74 mm, the wrist ≈ 56 mm. The arm is OPAQUE: a far arm that
 * recedes (`opacity` < 1) is drawn darker, never see-through.
 */
export function Arm2D({ s, e, w, opacity = 1 }: { s: Pt; e: Pt; w: Pt; opacity?: number }) {
  return SP_V2 ? <Arm2DV2 s={s} e={e} w={w} opacity={opacity} /> : <Arm2DOld s={s} e={e} w={w} opacity={opacity} />;
}
function Arm2DOld({ s, e, w, opacity = 1 }: { s: Pt; e: Pt; w: Pt; opacity?: number }) {
  const g = useMemo(() => {
    const k = 0.72;
    const len = Math.hypot(e[0] - s[0], e[1] - s[1]) || 1;
    const ax = Math.atan2(e[1] - s[1], e[0] - s[0]);
    const A = (al: number, ac: number): Pt => [s[0] + Math.cos(ax) * al - Math.sin(ax) * ac, s[1] + Math.sin(ax) * al + Math.cos(ax) * ac];
    const hem = len * k;
    // The sleeve: deltoid cap, then straight sides to a square hem.
    const cap = fromD(smoothPathD([A(-50, 0), A(-36, 46), A(8, 56), A(hem * 0.6, 52), A(hem + 30, 50), A(hem + 30, -50), A(hem * 0.6, -52), A(8, -56), A(-36, -48)]));
    const cut = Skia.PathBuilder.Make();
    const c0 = A(hem, -200);
    const c1 = A(hem, 200);
    const c2 = A(hem + 400, 200);
    const c3 = A(hem + 400, -200);
    cut.moveTo(c0[0], c0[1]);
    cut.lineTo(c1[0], c1[1]);
    cut.lineTo(c2[0], c2[1]);
    cut.lineTo(c3[0], c3[1]);
    cut.close();
    const sleeve = Skia.Path.MakeFromOp(cap, cut.build(), PathOp.Difference) ?? cap;
    // The bare arm: the shared anatomical outline (owner 2026-10-10) — the
    // elbow's point and crook, the forearm's swell, the narrow wrist.
    const skin = armPath(pt(s[0], s[1]), pt(e[0], e[1]), pt(w[0], w[1]), BARE_ARM);
    // The hem's shadow on the arm just below it.
    const hemShade = Skia.Path.MakeFromOp(skin, (() => {
      const q = Skia.PathBuilder.Make();
      const h0 = A(hem - 4, -120);
      const h1 = A(hem - 4, 120);
      const h2 = A(hem + 26, 120);
      const h3 = A(hem + 26, -120);
      q.moveTo(h0[0], h0[1]);
      q.lineTo(h1[0], h1[1]);
      q.lineTo(h2[0], h2[1]);
      q.lineTo(h3[0], h3[1]);
      q.close();
      return q.build();
    })(), PathOp.Intersect);
    const all = Skia.Path.MakeFromOp(skin, sleeve, PathOp.Union) ?? skin;
    // The sleeve's ROOT melts into the shirt body (owner 2026-10-15: "plug and
    // position interchangeable limbs"): no contour round the deltoid cap —
    // the shirt's own outline is the shoulder line — and the cloth lit by the
    // torso's gradient. `root` is where the contour stops (a disc over the
    // shoulder joint, the cap's depth).
    const root = Skia.PathBuilder.Make();
    root.addCircle(s[0] + Math.cos(ax) * 6, s[1] + Math.sin(ax) * 6, 62);
    // The view: a side view's shoulder is ≈ 1400 mm up (y < 0); a top view's
    // z is within a metre of the midline.
    const sideView = s[1] < -500;
    const cloth = sideView ? SIDE_CLOTH : TOP_CLOTH;
    // ONE GARMENT (figure pass 3, owner 2026-10-15: "shoulder transitions
    // from shirt sleeves to the shirt body look very unnatural and plug …
    // interchangeable limbs"): on the standing player's own shoulder, where
    // the sleeve lies over the shirt body its edge is only a soft fold (the
    // full contour stays on the figure's silhouette), and the sleeve is SEWN
    // in — a faint armhole seam round the deltoid's cap, and two soft folds
    // where the cloth gathers under the arm (side view).
    const own = Math.abs(s[0] - PLAYER.shoulderX) < 1 && (sideView ? Math.abs(s[1] + PLAYER.shoulderH) < 1 : Math.abs(Math.abs(s[1]) - PLAYER.shoulderZ) < 1);
    const shirt = own ? fromD(smoothPathD(sideView ? SIDE_TORSO : TOP_SHOULDERS)) : null;
    const seam = Skia.PathBuilder.Make();
    const folds = Skia.PathBuilder.Make();
    if (shirt) {
      const arc = fromD(smoothPathD([A(30, -47), A(-6, -40), A(-26, -22), A(-31, 0), A(-26, 22), A(-6, 40), A(30, 47)], false));
      seam.addPath(arc); // painted inside the sleeve only
      if (sideView) {
        // Under the arm, on its front (toward +x): the cloth pulled from the armpit.
        const f = Math.sin(ax) >= 0 ? 1 : -1;
        folds.addPath(fromD(smoothPathD([A(30, -46 * f), A(hem * 0.38, -30 * f), A(hem * 0.62, -22 * f)], false)));
        folds.addPath(fromD(smoothPathD([A(52, -50 * f), A(hem * 0.6, -38 * f)], false)));
      }
    }
    return { skin, sleeve, hemShade, all, root: root.build(), cloth, shirt, seam: seam.build(), folds: folds.build() };
  }, [s, e, w]);
  const shade = Math.min(0.6, (1 - Math.max(0, Math.min(1, opacity))) * 1.6);
  return (
    <Group>
      <Path path={g.skin}>
        <LinearGradient start={vec(s[0] - 60, s[1] - 60)} end={vec(w[0] + 60, w[1] + 60)} colors={SKIN} />
      </Path>
      {g.hemShade ? (
        <Path path={g.hemShade} color="#000" opacity={0.28}>
          <BlurMask blur={6} style="normal" />
        </Path>
      ) : null}
      <Path path={g.skin} style="stroke" strokeWidth={2} color={SKIN_RIM} />
      <Path path={g.sleeve}>
        <LinearGradient start={vec(g.cloth[0], g.cloth[1])} end={vec(g.cloth[2], g.cloth[3])} colors={SLEEVE} />
      </Path>
      {g.shirt ? (
        <>
          {/* The silhouette: the full contour, outside the shirt body. */}
          <Group clip={g.shirt} invertClip>
            <Path path={g.sleeve} style="stroke" strokeWidth={2.2} color={SLEEVE_RIM} />
          </Group>
          {/* Over the shirt body: a soft fold, none at all inside the shoulder. */}
          <Group clip={g.shirt}>
            <Group clip={g.root} invertClip>
              <Path path={g.sleeve} style="stroke" strokeWidth={1.5} color={SLEEVE_RIM} opacity={0.36} />
            </Group>
          </Group>
          <Group clip={g.sleeve}>
            <Group transform={[{ translateX: -1.2 }, { translateY: -1.6 }]}>
              <Path path={g.seam} style="stroke" strokeWidth={1.1} strokeCap="round" color={SLEEVE[0]} opacity={0.45} />
              <Path path={g.folds} style="stroke" strokeWidth={1.6} strokeCap="round" color={SLEEVE[0]} opacity={0.3} />
            </Group>
            <Path path={g.seam} style="stroke" strokeWidth={1.3} strokeCap="round" color={SLEEVE_RIM} opacity={0.42} />
            <Path path={g.folds} style="stroke" strokeWidth={2.2} strokeCap="round" color={SLEEVE_RIM} opacity={0.3} />
          </Group>
        </>
      ) : (
        <Group clip={g.root} invertClip>
          <Path path={g.sleeve} style="stroke" strokeWidth={2.2} color={SLEEVE_RIM} />
        </Group>
      )}
      {shade > 0 ? <Path path={g.all} color="#000" opacity={shade} /> : null}
    </Group>
  );
}
