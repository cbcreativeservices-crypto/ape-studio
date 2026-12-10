/**
 * THE STUDIO HEADPHONE MIX from above (owner 2026-10-15), drawn from the pure
 * geometry in cueMix.ts at true size in the caller's plan (mm):
 *
 *   • a personal headphone mixer at each performer's station — its sloped
 *     panel with the channel knobs, the master knob and the small display,
 *     clamped on a round-base stand — its front (the phones jack) toward the
 *     performer;
 *   • the performer's closed-back headphones on the head from above — or,
 *     where the plan draws no figure, resting on the seat drawn FACE-ON
 *     (band over two cups) so they read as headphones — plugged into that
 *     mixer by its own cord;
 *   • each mixer's own feed back to the distribution point at the room edge
 *     (CONTROL ROOM), every feed its own traceable lane (D70).
 *
 * The caller adds the words (HEADPHONE MIX, CONTROL ROOM) through its own
 * label layout: `cueLabels` gives them.
 */
import { useMemo } from 'react';
import { BlurMask, Circle, Group, LinearGradient, Path, RadialGradient, Skia, vec } from '@shopify/react-native-skia';
import { CUE_MIXER, cueCups, cueFeeds, cueHub, cueSeats, cueStationPhones, PHONES_FRONT, type CueRig, type CueStation, type PlanPt } from './cueMix.ts';

type SkPath = ReturnType<typeof Skia.Path.Make>;
const INK = '#08080a';
/** The feed cables: one colour, so a learner follows each one by its lane. */
export const CUE_FEED_COLOR = '#5fb3d9';
const PHONES_COLOR = '#c3c7cf';

function rr(x0: number, y0: number, x1: number, y1: number, r: number): SkPath {
  const p = Skia.PathBuilder.Make();
  p.addRRect(Skia.RRectXY(Skia.XYWHRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0)), r, r));
  return p.build();
}
function polyline(pts: readonly PlanPt[]): SkPath {
  const p = Skia.PathBuilder.Make();
  pts.forEach((q, i) => (i === 0 ? p.moveTo(q.u, q.v) : p.lineTo(q.u, q.v)));
  return p.build();
}

/** One personal mixer in its local frame (front = +x, toward the performer). */
function MixerTop() {
  const g = useMemo(() => {
    const W = CUE_MIXER.d; // along x (depth)
    const H = CUE_MIXER.w; // along y (width)
    const body = rr(-W / 2, -H / 2, W / 2, H / 2, 16);
    const panel = rr(-W / 2 + 14, -H / 2 + 12, W / 2 - 22, H / 2 - 12, 10);
    const lip = rr(W / 2 - 22, -H / 2 + 8, W / 2, H / 2 - 8, 8);
    const knobs: { x: number; y: number }[] = [];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) knobs.push({ x: -W / 2 + 34 + i * 30, y: -H / 2 + 34 + j * 30 });
    const screen = rr(-W / 2 + 26, H / 2 - 92, -W / 2 + 70, H / 2 - 30, 4);
    return { body, panel, lip, knobs, screen, W, H };
  }, []);
  return (
    <Group>
      <Group transform={[{ translateX: 10 }, { translateY: 12 }]}>
        <Path path={g.body} color="#000" opacity={0.5}>
          <BlurMask blur={14} style="normal" />
        </Path>
      </Group>
      <Path path={g.body}>
        <LinearGradient start={vec(-g.W / 2, -g.H / 2)} end={vec(g.W / 2, g.H / 2)} colors={['#4b4f59', '#2a2c33', '#15161a']} />
      </Path>
      <Path path={g.panel} color="#1c1d22" />
      <Path path={g.lip} color="#3a3d45" />
      {g.knobs.map((k, i) => (
        <Circle key={i} cx={k.x} cy={k.y} r={9}>
          <RadialGradient c={vec(k.x - 3, k.y - 3)} r={12} colors={['#e9ecf2', '#8a8f99', '#30333a']} />
        </Circle>
      ))}
      <Circle cx={g.W / 2 - 52} cy={g.H / 2 - 52} r={22}>
        <RadialGradient c={vec(g.W / 2 - 58, g.H / 2 - 58)} r={28} colors={['#f2f4f8', '#9aa0ab', '#3a3d45']} />
      </Circle>
      <Path path={g.screen} color="#2f6f8f" opacity={0.9} />
      <Path path={g.body} style="stroke" strokeWidth={3} color="#6a6f7a" />
      {/* the phones jack on the front edge */}
      <Circle cx={g.W / 2 - 6} cy={0} r={8} color={INK} />
    </Group>
  );
}

/** The stand's round cast base under the mixer (plan, true size). */
function StandBase({ at }: { at: PlanPt }) {
  return (
    <Group>
      <Circle cx={at.u + 8} cy={at.v + 10} r={CUE_MIXER.baseR} color="#000" opacity={0.45}>
        <BlurMask blur={12} style="normal" />
      </Circle>
      <Circle cx={at.u} cy={at.v} r={CUE_MIXER.baseR}>
        <RadialGradient c={vec(at.u - 50, at.v - 50)} r={CUE_MIXER.baseR * 1.6} colors={['#5a5e68', '#2a2c32', '#121316']} />
      </Circle>
      <Circle cx={at.u} cy={at.v} r={CUE_MIXER.baseR} style="stroke" strokeWidth={4} color="#7a7f8a" />
    </Group>
  );
}

/** Closed-back headphones from above: two cups either side of the head and
 *  the band over the crown. */
function PhonesTop({ s }: { s: CueStation }) {
  const g = useMemo(() => {
    const [a, b] = cueCups(s);
    const band = Skia.PathBuilder.Make();
    const bu = -Math.cos(s.facing) * 30;
    const bv = -Math.sin(s.facing) * 30;
    band.moveTo(a.u, a.v);
    band.quadTo(s.head.u + bu, s.head.v + bv, b.u, b.v);
    return { a, b, band: band.build() };
  }, [s]);
  const deg = s.facing;
  const cup = (c: PlanPt, k: number) => (
    <Group key={k} transform={[{ translateX: c.u }, { translateY: c.v }, { rotate: deg }]}>
      <Path path={rr(-48, -30, 48, 30, 26)}>
        <LinearGradient start={vec(-48, -30)} end={vec(48, 30)} colors={['#3a3d45', '#1b1c20', '#0b0b0d']} />
      </Path>
      <Path path={rr(-48, -30, 48, 30, 26)} style="stroke" strokeWidth={3} color="#7a7f8a" />
    </Group>
  );
  return (
    <Group>
      <Path path={g.band} style="stroke" strokeWidth={22} strokeCap="round" color="#141518" />
      <Path path={g.band} style="stroke" strokeWidth={12} strokeCap="round" color="#6a6f7a" />
      {cup(g.a, 0)}
      {cup(g.b, 1)}
    </Group>
  );
}

/** Closed-back headphones at rest with no one wearing them, drawn FACE-ON
 *  (owner 2026-10-15: from above, a lone pair is two pills and a bar that
 *  nobody reads as headphones): the padded band's arc over the two cups,
 *  the sliders, each cup's shell with its cushion on the inner face — true
 *  size (PHONES_FRONT), centred where they rest. */
function PhonesFront({ at }: { at: PlanPt }) {
  const g = useMemo(() => {
    const F = PHONES_FRONT;
    const band = Skia.PathBuilder.Make();
    band.moveTo(-F.cupU, F.cupTop - 18);
    band.cubicTo(-F.cupU, F.bandTop - 4, F.cupU, F.bandTop - 4, F.cupU, F.cupTop - 18);
    const pad = Skia.PathBuilder.Make();
    pad.moveTo(-F.cupU * 0.62, F.bandTop + 26);
    pad.cubicTo(-F.cupU * 0.4, F.bandTop + 8, F.cupU * 0.4, F.bandTop + 8, F.cupU * 0.62, F.bandTop + 26);
    const cups = [-1, 1].map((k) => {
      const cx = k * F.cupU;
      const shell = rr(cx - F.cupW / 2, F.cupTop, cx + F.cupW / 2, F.cupBot, 22);
      // the cushion on the inner face (toward the other cup)
      const cushion = rr(k > 0 ? cx - F.cupW / 2 - 6 : cx + F.cupW / 2 - 14, F.cupTop + 8, k > 0 ? cx - F.cupW / 2 + 14 : cx + F.cupW / 2 + 6, F.cupBot - 8, 9);
      const slider = rr(cx - 6, F.cupTop - 24, cx + 6, F.cupTop + 4, 4);
      return { shell, cushion, slider, cx };
    });
    return { band: band.build(), pad: pad.build(), cups, F };
  }, []);
  return (
    <Group transform={[{ translateX: at.u }, { translateY: at.v }]}>
      <Group transform={[{ translateX: 8 }, { translateY: 10 }]} opacity={0.5}>
        <Path path={g.band} style="stroke" strokeWidth={g.F.bandW + 6} strokeCap="round" color="#000">
          <BlurMask blur={8} style="normal" />
        </Path>
        {g.cups.map((c, i) => (
          <Path key={i} path={c.shell} color="#000">
            <BlurMask blur={8} style="normal" />
          </Path>
        ))}
      </Group>
      <Path path={g.band} style="stroke" strokeWidth={g.F.bandW + 6} strokeCap="round" color={INK} />
      <Path path={g.band} style="stroke" strokeWidth={g.F.bandW} strokeCap="round" color="#4a4e57" />
      <Path path={g.pad} style="stroke" strokeWidth={9} strokeCap="round" color="#1b1c20" />
      {g.cups.map((c, i) => (
        <Group key={i}>
          <Path path={c.slider} color="#9aa0ab" />
          <Path path={c.cushion} color="#1b1c20" />
          <Path path={c.shell}>
            <LinearGradient start={vec(c.cx - g.F.cupW / 2, g.F.cupTop)} end={vec(c.cx + g.F.cupW / 2, g.F.cupBot)} colors={['#5a5e68', '#2a2c32', '#121316']} />
          </Path>
          <Path path={c.shell} style="stroke" strokeWidth={3} color="#8a8f9a" />
        </Group>
      ))}
    </Group>
  );
}

/** The distribution point at the room edge: a wall box with a jack per feed. */
function HubTop({ rig }: { rig: CueRig }) {
  const r = cueHub(rig).rect;
  return (
    <Group>
      <Path path={rr(r.u0, r.v0, r.u1, r.v1, 10)}>
        <LinearGradient start={vec(r.u0, r.v0)} end={vec(r.u1, r.v1)} colors={['#8f949f', '#4a4e57', '#24262c']} />
      </Path>
      <Path path={rr(r.u0, r.v0, r.u1, r.v1, 10)} style="stroke" strokeWidth={4} color={INK} />
    </Group>
  );
}

/**
 * The whole headphone mix for one studio plan. Draw it AFTER the figures so
 * the headphones sit on the heads; feeds and stands go under the mixers.
 * A station marked `alone` (no figure drawn) gets its headphones face-on,
 * resting where the player sits (PhonesFront).
 */
export function CueMixPlan({ rig }: { rig: CueRig }) {
  const feeds = useMemo(() => cueFeeds(rig).map((c) => polyline(c.pts)), [rig]);
  const cords = useMemo(
    () =>
      rig.stations.flatMap(cueStationPhones).map((c) => {
        const p = Skia.PathBuilder.Make();
        p.moveTo(c.pts[0].u, c.pts[0].v);
        p.quadTo(c.pts[1].u, c.pts[1].v, c.pts[2].u, c.pts[2].v);
        return p.build();
      }),
    [rig],
  );
  return (
    <Group>
      {feeds.map((p, i) => (
        <Group key={`f${i}`}>
          <Path path={p} style="stroke" strokeWidth={26} strokeJoin="round" strokeCap="round" color={INK} opacity={0.85} />
          <Path path={p} style="stroke" strokeWidth={16} strokeJoin="round" strokeCap="round" color={CUE_FEED_COLOR} />
        </Group>
      ))}
      <HubTop rig={rig} />
      {rig.stations.map((s) => (
        <StandBase key={`b${s.id}`} at={s.at} />
      ))}
      {rig.stations.map((s) => {
        // its front toward the player(s) it serves (a shared box: toward the pair)
        const seats = cueSeats(s);
        const hu = seats.reduce((a, p) => a + p.head.u, 0) / seats.length;
        const hv = seats.reduce((a, p) => a + p.head.v, 0) / seats.length;
        const ang = Math.atan2(hv - s.at.v, hu - s.at.u);
        return (
          <Group key={`m${s.id}`} transform={[{ translateX: s.at.u }, { translateY: s.at.v }, { rotate: ang }]}>
            <MixerTop />
          </Group>
        );
      })}
      {cords.map((p, i) => (
        <Group key={`c${i}`}>
          <Path path={p} style="stroke" strokeWidth={16} strokeCap="round" color={INK} opacity={0.85} />
          <Path path={p} style="stroke" strokeWidth={9} strokeCap="round" color={PHONES_COLOR} />
        </Group>
      ))}
      {rig.stations.flatMap((s) => cueSeats(s).map((p) => (p.alone ? <PhonesFront key={`p${p.id}`} at={p.head} /> : <PhonesTop key={`p${p.id}`} s={{ ...s, ...p }} />)))}
    </Group>
  );
}

export { cueLabels } from './cueMix.ts';
