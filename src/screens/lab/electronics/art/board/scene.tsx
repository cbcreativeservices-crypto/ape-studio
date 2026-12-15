/**
 * Electronics Workbench lab, Lesson 19: THE CIRCUIT BOARD (BoardPanel) and THE INSTRUMENT STRIP (BoardStrip).
 * Skia paints what geometry.ts returns from the bench model's Scene19; every word is RN Text over the canvas
 * (sharedB Lbl, never under 9 pt). Static: nothing moves. Builder BENCH-E1, 2026-12-14.
 *
 * THE BOARD, painted in this order:
 *   1. the solder mask (a dark blue-black board, so no color here reads as "OK" green) and its edge;
 *   2. the 0 V plane (bottom copper): shaded copper with clearances cut round every other-net pad, via and the
 *      bottom track. Bright on BOTTOM, faint on TOP; its edge in the lit color when SELECT lights it;
 *   3. the tracks: the layer shown in copper, the other layer faint. A lit track gets a soft glow and a bright core
 *      (KEY: "Bright outline");
 *   4. the parts' bodies (TOP: as they look; BOTTOM: faint, seen through the board), with each resistor's four
 *      bands from its pad-1 end, each electrolytic's stripe toward the pad its striped lead sits in, U1's notch; a
 *      part that is not fitted (board E's C2) is a dashed silkscreen outline round its empty pads;
 *   5. the pads (through-hole: a tinned ring with its hole, both layers bright; surface-mount: TOP only) and the
 *      vias (a ring with a dot); a lit pad gets a ring in the lit color; the selected part an outline on its body;
 *   6. the fault marks the scene lists (board B's solder blob, board D's hairline crack), nothing else;
 *   7. the return loop (KEY: "Bright loop"), its own color: on the layer shown a solid line, on the other layer
 *      dashed, the bench supply's leg past J3 dashed, the leg through U1 as U1's outline in the loop's color;
 *   8. where SELECT's light stops at a break (board D), a ring in the lit color (BOTTOM view);
 * then the words: names, U1's pin numbers, "+" marks (TOP), and the words column ("BOTTOM LAYER, SEEN THROUGH THE
 * BOARD FROM ABOVE").
 *
 * THE STRIP: the selected part's parts-list lines; the tool line; the reading (or the meter kit's refused state:
 * dashes and REFUSED), or the scope's trace in its box with the level and 0 V words beside it.
 *
 * Not accessible itself: the bench gives the picture its words (the model's summary).
 */
import { useMemo, type ReactNode } from 'react';
import { View } from 'react-native';
import { Canvas, Circle, DashPathEffect, Group, Line, Path, Rect, RoundedRect, vec } from '@shopify/react-native-skia';
import { INK, Lbl, mk } from '../../../grounding/art/sharedB/parts';
import type { Scene19, ScenePart19 } from '../../benches/lesson19Model';
import { PANEL_INK } from '../panels/swatches';
import { BAND_INK, BODY_EDGE, BODY_INK, LEAD_INK } from '../resistorBands/geometry';
import { TEXT_SLACK } from '../schematic/geometry';
import { RETURN_W, STOP_R_MM, boardLayout, stripLayout, toScreen, type BoardLayout, type Box } from './geometry';

/** Every paint the board and the strip use (one place, so the KEY swatches match). */
export const PCB_INK = {
  mask: '#141c28',
  maskEdge: '#3b4659',
  copper: '#b5793f',
  copperFaint: 'rgba(181,121,63,0.24)',
  plane: 'rgba(181,121,63,0.34)',
  planeFaint: 'rgba(181,121,63,0.09)',
  pad: '#cfd3da',
  padFaint: 'rgba(207,211,218,0.32)',
  hole: '#07090c',
  silk: '#e9eaee',
  bodyFaint: 0.28,
  lit: '#ffc83d',
  litGlow: 'rgba(255,200,61,0.38)',
  ret: '#5fd0ff',
  film: '#b8432f',
  smd: '#c2a578',
  cap: '#2b4a7a',
  capStripe: '#d6dbe3',
  chip: '#1d1f24',
  chipEdge: '#5a5f69',
  header: '#25272c',
  blob: '#dfe3e8',
} as const;

const LBL_CENTER = 0.045;
const BAND_AT = [0.16, 0.3, 0.44, 0.78] as const;
const BAND_W = 0.09;

const pathOfPts = (pts: readonly { x: number; y: number }[]) => mk(pts.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join(' '));

function bodyBox(L: BoardLayout, p: ScenePart19): Box {
  const b = p.body.kind === 'rect' ? p.body.rect : { x: p.body.c.x - p.body.r, y: p.body.c.y - p.body.r, w: 2 * p.body.r, h: 2 * p.body.r };
  const a = toScreen(L, b);
  return { x: a.x, y: a.y, w: b.w * L.k, h: b.h * L.k };
}

/** One part's body as it looks from above (no pads; those are drawn after). */
function PartBody({ L, p, faint }: { L: BoardLayout; p: ScenePart19; faint: boolean }): ReactNode {
  const B = bodyBox(L, p);
  const sw = Math.max(0.8, 0.12 * L.k);
  const k = L.k;
  if (!p.fitted) {
    return (
      <Rect x={B.x} y={B.y} width={B.w} height={B.h} style="stroke" strokeWidth={sw} color={PCB_INK.silk}>
        <DashPathEffect intervals={[0.5 * k, 0.4 * k]} />
      </Rect>
    );
  }
  let inner: ReactNode = null;
  switch (p.kind) {
    case 'resistor_axial': {
      const horiz = B.w > B.h;
      const pad1 = p.pads[0]!.at;
      const c1 = toScreen(L, pad1);
      const fromStart = horiz ? Math.abs(c1.x - B.x) < Math.abs(c1.x - (B.x + B.w)) : Math.abs(c1.y - B.y) < Math.abs(c1.y - (B.y + B.h));
      const len = horiz ? B.w : B.h;
      const leads = p.pads.map((pd, i) => {
        const c = toScreen(L, pd.at);
        const end = horiz ? { x: c.x < B.x ? B.x : B.x + B.w, y: c.y } : { x: c.x, y: c.y < B.y ? B.y : B.y + B.h };
        return <Line key={`ld${i}`} p1={vec(c.x, c.y)} p2={vec(end.x, end.y)} strokeWidth={Math.max(1, 0.5 * k)} color={LEAD_INK} />;
      });
      const bands = (p.bands ?? []).map((band, i) => {
        const f = fromStart ? BAND_AT[i]! : 1 - BAND_AT[i]! - BAND_W;
        return horiz ? (
          <Rect key={`b${i}`} x={B.x + f * len} y={B.y} width={BAND_W * len} height={B.h} color={BAND_INK[band]} />
        ) : (
          <Rect key={`b${i}`} x={B.x} y={B.y + f * len} width={B.w} height={BAND_W * len} color={BAND_INK[band]} />
        );
      });
      const r = Math.min(B.w, B.h) / 2;
      inner = (
        <Group>
          {leads}
          <RoundedRect x={B.x} y={B.y} width={B.w} height={B.h} r={r} color={BODY_INK} />
          {bands}
          <RoundedRect x={B.x} y={B.y} width={B.w} height={B.h} r={r} style="stroke" strokeWidth={sw} color={BODY_EDGE} />
        </Group>
      );
      break;
    }
    case 'film_box':
      inner = <RoundedRect x={B.x} y={B.y} width={B.w} height={B.h} r={0.4 * k} color={PCB_INK.film} />;
      break;
    case 'smd_0805':
      inner = <Rect x={B.x} y={B.y} width={B.w} height={B.h} color={PCB_INK.smd} />;
      break;
    case 'electrolytic': {
      const c = { x: B.x + B.w / 2, y: B.y + B.h / 2 };
      const r = B.w / 2;
      const sp = p.pads.find((pd) => pd.id === p.stripePad)!.at;
      const s = toScreen(L, sp);
      const dx = Math.sign(s.x - c.x) || 1;
      // the stripe: the third of the can toward the striped lead's pad
      const clip = mk(`M${c.x - r} ${c.y} A${r} ${r} 0 1 0 ${c.x + r} ${c.y} A${r} ${r} 0 1 0 ${c.x - r} ${c.y} Z`);
      inner = (
        <Group>
          <Circle cx={c.x} cy={c.y} r={r} color={PCB_INK.cap} />
          <Group clip={clip}>
            <Rect x={dx > 0 ? c.x + r * 0.42 : c.x - r} y={c.y - r} width={r * 0.58} height={2 * r} color={PCB_INK.capStripe} />
          </Group>
          <Circle cx={c.x} cy={c.y} r={r} style="stroke" strokeWidth={sw} color={PCB_INK.chipEdge} />
        </Group>
      );
      break;
    }
    case 'dip8': {
      inner = (
        <Group>
          <RoundedRect x={B.x} y={B.y} width={B.w} height={B.h} r={0.3 * k} color={PCB_INK.chip} />
          <RoundedRect x={B.x} y={B.y} width={B.w} height={B.h} r={0.3 * k} style="stroke" strokeWidth={sw} color={PCB_INK.chipEdge} />
        </Group>
      );
      break;
    }
    case 'header_2':
      inner = <Rect x={B.x} y={B.y} width={B.w} height={B.h} color={PCB_INK.header} />;
      break;
    default:
      inner = null;
  }
  return <Group opacity={faint ? PCB_INK.bodyFaint : 1}>{inner}</Group>;
}

export function BoardPanel({ w, h, ts, scene }: { w: number; h: number; ts: number; scene: Scene19 }) {
  const L = useMemo(() => boardLayout(scene, w, h, ts), [scene, w, h, ts]);
  const k = L.k;
  const top = scene.layer === 'top';
  const S = (p: { x: number; y: number }) => toScreen(L, p);
  const planeShown = scene.plane.onShownLayer;
  const inset = scene.plane.insetMm * k;
  const clr = scene.plane.clearanceMm * k;
  const notch = S(scene.silk.u1Notch);
  const u1 = scene.parts.find((p) => p.id === 'U1')!;
  const u1Box = bodyBox(L, u1);
  const rp = scene.returnPath;
  const insideLeg = !!rp && rp.segments.some((s) => s.layer === 'inside');
  return (
    <View style={{ width: w, height: h }} pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants">
      <Canvas style={{ position: 'absolute', left: 0, top: 0, width: w, height: h }}>
        {/* 1. the board */}
        <RoundedRect x={L.board.x} y={L.board.y} width={L.board.w} height={L.board.h} r={1.5 * k} color={PCB_INK.mask} />
        <RoundedRect x={L.board.x} y={L.board.y} width={L.board.w} height={L.board.h} r={1.5 * k} style="stroke" strokeWidth={Math.max(1, 0.2 * k)} color={PCB_INK.maskEdge} />
        {/* 2. the 0 V plane, with its clearances */}
        <Rect x={L.board.x + inset} y={L.board.y + inset} width={L.board.w - 2 * inset} height={L.board.h - 2 * inset} color={planeShown ? PCB_INK.plane : PCB_INK.planeFaint} />
        {scene.parts.flatMap((p) => p.pads.filter((pd) => pd.through && pd.net !== '0V').map((pd) => {
          const c = S(pd.at);
          return <Circle key={`cl${pd.id}`} cx={c.x} cy={c.y} r={(Math.max(pd.w, pd.h) / 2) * k + clr} color={PCB_INK.mask} />;
        }))}
        {scene.vias.filter((v) => !scene.plane.ties.includes(v.id)).map((v) => {
          const c = S(v.at);
          return <Circle key={`clv${v.id}`} cx={c.x} cy={c.y} r={(v.padMm / 2) * k + clr} color={PCB_INK.mask} />;
        })}
        {scene.traces.filter((t) => t.layer === 'bottom').map((t) => (
          <Path key={`clt${t.id}`} path={pathOfPts(t.pts.map(S))} style="stroke" strokeWidth={t.widthMm * k + 2 * clr} strokeCap="round" strokeJoin="round" color={PCB_INK.mask} />
        ))}
        {scene.plane.lit ? <Rect x={L.board.x + inset} y={L.board.y + inset} width={L.board.w - 2 * inset} height={L.board.h - 2 * inset} style="stroke" strokeWidth={1.6 * ts} color={PCB_INK.lit} /> : null}
        {/* 3. the tracks: the other layer first (faint), then the layer shown */}
        {[...scene.traces].sort((a, b) => Number(a.onShownLayer) - Number(b.onShownLayer)).map((t) => {
          const path = pathOfPts(t.pts.map(S));
          const wpt = t.widthMm * k;
          return (
            <Group key={`t${t.id}`}>
              {t.lit && t.onShownLayer ? <Path path={path} style="stroke" strokeWidth={wpt + 2.4 * ts} strokeCap="round" strokeJoin="round" color={PCB_INK.litGlow} /> : null}
              <Path path={path} style="stroke" strokeWidth={wpt} strokeCap="round" strokeJoin="round" color={t.lit ? (t.onShownLayer ? PCB_INK.lit : PCB_INK.litGlow) : t.onShownLayer ? PCB_INK.copper : PCB_INK.copperFaint} />
            </Group>
          );
        })}
        {/* 4. the bodies */}
        {scene.parts.map((p) => (
          <PartBody key={`b${p.id}`} L={L} p={p} faint={!top} />
        ))}
        {/* U1's pin-1 notch */}
        <Circle cx={notch.x} cy={notch.y} r={0.7 * k} color={top ? PCB_INK.mask : 'rgba(20,28,40,0.4)'} />
        {/* 5. pads and vias */}
        {scene.parts.flatMap((p) =>
          p.pads.map((pd) => {
            const c = S(pd.at);
            const bright = pd.through || top;
            const ink = bright ? PCB_INK.pad : PCB_INK.padFaint;
            const ww = pd.w * k;
            const hh = pd.h * k;
            return (
              <Group key={`p${pd.id}`}>
                {pd.shape === 'round' ? <Circle cx={c.x} cy={c.y} r={ww / 2} color={ink} /> : <Rect x={c.x - ww / 2} y={c.y - hh / 2} width={ww} height={hh} color={ink} />}
                {pd.through ? <Circle cx={c.x} cy={c.y} r={0.4 * k} color={PCB_INK.hole} /> : null}
                {pd.lit ? (pd.shape === 'round' ? <Circle cx={c.x} cy={c.y} r={ww / 2 + 0.6 * ts} style="stroke" strokeWidth={1.4 * ts} color={PCB_INK.lit} /> : <Rect x={c.x - ww / 2 - 0.6 * ts} y={c.y - hh / 2 - 0.6 * ts} width={ww + 1.2 * ts} height={hh + 1.2 * ts} style="stroke" strokeWidth={1.4 * ts} color={PCB_INK.lit} />) : null}
              </Group>
            );
          }),
        )}
        {scene.vias.map((v) => {
          const c = S(v.at);
          return (
            <Group key={`v${v.id}`}>
              <Circle cx={c.x} cy={c.y} r={(v.padMm / 2) * k} color={PCB_INK.pad} />
              <Circle cx={c.x} cy={c.y} r={(v.drillMm / 2) * k} color={PCB_INK.hole} />
              {v.lit ? <Circle cx={c.x} cy={c.y} r={(v.padMm / 2) * k + 0.6 * ts} style="stroke" strokeWidth={1.2 * ts} color={PCB_INK.lit} /> : null}
            </Group>
          );
        })}
        {/* the selected part: an outline on its body's edge */}
        {scene.parts
          .filter((p) => p.selected)
          .map((p) => {
            const B = bodyBox(L, p);
            return p.body.kind === 'circle' ? (
              <Circle key={`sel${p.id}`} cx={B.x + B.w / 2} cy={B.y + B.h / 2} r={B.w / 2} style="stroke" strokeWidth={1.6 * ts} color={PCB_INK.lit} />
            ) : (
              <Rect key={`sel${p.id}`} x={B.x} y={B.y} width={B.w} height={B.h} style="stroke" strokeWidth={1.6 * ts} color={PCB_INK.lit} />
            );
          })}
        {/* 6. the fault marks the scene lists */}
        {scene.faults.map((f, i) => {
          const m = f.mark;
          if (m.kind === 'solder_blob') {
            const a = S(m.rect);
            return <RoundedRect key={`f${i}`} x={a.x} y={a.y} width={m.rect.w * k} height={m.rect.h * k} r={0.5 * k} color={PCB_INK.blob} />;
          }
          if (m.kind === 'crack') return <Path key={`f${i}`} path={pathOfPts(m.pts.map(S))} style="stroke" strokeWidth={Math.max(1.2, 0.3 * k)} strokeJoin="miter" color={PCB_INK.mask} />;
          return null;
        })}
        {/* 7. the return loop */}
        {rp
          ? rp.segments.map((seg, i) => {
              if (seg.layer === 'inside' || !seg.conducts) return null;
              const solid = seg.layer === scene.layer;
              return (
                <Path key={`r${i}`} path={pathOfPts(seg.pts.map(S))} style="stroke" strokeWidth={RETURN_W * ts} strokeCap="round" strokeJoin="round" color={PCB_INK.ret}>
                  {solid ? null : <DashPathEffect intervals={[3 * ts, 2.2 * ts]} />}
                </Path>
              );
            })
          : null}
        {insideLeg ? <Rect x={u1Box.x} y={u1Box.y} width={u1Box.w} height={u1Box.h} style="stroke" strokeWidth={RETURN_W * ts} color={PCB_INK.ret} /> : null}
        {/* 8. where the light stops */}
        {scene.selected.stopsAt && !top ? (
          <Circle cx={S(scene.selected.stopsAt.at).x} cy={S(scene.selected.stopsAt.at).y} r={STOP_R_MM * k} style="stroke" strokeWidth={1.4 * ts} color={PCB_INK.lit} />
        ) : null}
      </Canvas>
      {/* The words column ("BOARD A", "TOP", "LAYER,", "SEEN FROM", "ABOVE") is drawn flush left at its own x, one
          edge for every line: centered on its estimated width, each line sat in by its own estimate's error and the
          column read ragged (review WK2-C-19-01, FX6 round 4). The other words stay centered on their marks. */}
      {L.words.map((l) =>
        l.role === 'column' ? (
          <Lbl key={l.id} x={l.x} y={l.cy + LBL_CENTER * l.fs} fs={l.fs} align="left" width={l.w + TEXT_SLACK * ts} color={INK.print}>
            {l.text}
          </Lbl>
        ) : (
          <Lbl key={l.id} x={l.x + l.w / 2} y={l.cy + LBL_CENTER * l.fs} fs={l.fs} width={l.w + TEXT_SLACK * ts} color={PCB_INK.silk}>
            {l.text}
          </Lbl>
        ),
      )}
    </View>
  );
}

const STRIP_TONE = { title: INK.print, line: INK.dim, reading: INK.print, refused: INK.red, level: INK.dim } as const;

export function BoardStrip({ w, h, ts, scene }: { w: number; h: number; ts: number; scene: Scene19 }) {
  const S = useMemo(() => stripLayout(scene, w, h, ts), [scene, w, h, ts]);
  const t = S.trace;
  return (
    <View style={{ width: w, height: h }} pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants">
      <Canvas style={{ position: 'absolute', left: 0, top: 0, width: w, height: h }}>
        <RoundedRect x={0.5} y={0.5} width={w - 1} height={h - 1} r={4 * ts} color={INK.glass} />
        <Line p1={vec(S.right.x - 2 * ts, S.left.y)} p2={vec(S.right.x - 2 * ts, S.left.y + S.left.h)} strokeWidth={0.8} color={INK.faint} />
        {t ? (
          <Group>
            <RoundedRect x={t.box.x} y={t.box.y} width={t.box.w} height={t.box.h} r={2 * ts} color={PANEL_INK.plotGlass} />
            <Line p1={vec(t.box.x, t.zeroY)} p2={vec(t.box.x + t.box.w, t.zeroY)} strokeWidth={0.8} color={PANEL_INK.gridZero}>
              <DashPathEffect intervals={[2 * ts, 2 * ts]} />
            </Line>
            <Path path={pathOfPts(t.pts)} style="stroke" strokeWidth={1.3 * ts} strokeJoin="round" strokeCap="round" color={PANEL_INK.trace.a} />
          </Group>
        ) : null}
      </Canvas>
      {S.words.map((l) => (
        <Lbl key={l.id} x={l.x} y={l.cy + LBL_CENTER * l.fs} fs={l.fs} align="left" width={l.w + TEXT_SLACK * ts} color={STRIP_TONE[l.tone]} value={l.tone === 'reading'}>
          {l.text}
        </Lbl>
      ))}
    </View>
  );
}
