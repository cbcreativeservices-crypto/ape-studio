/**
 * THE THUMB SEARCH, FASTER AND THE SAME (2026-12-10/11, HOLD J of the overnight report).
 *
 * The Acoustic Guitar lesson stopped the app for ≈ 3.5 min on its first visit (Pixel, dev build): the player's
 * hands are fitted on first use, and every trial frame of `fitHand` runs `reachThumb`, a sweep of 1,440 thumb
 * poses and a refinement — millions of thumb sums. `reachThumb` now takes the pad without building the whole
 * digit, works each joint out once for the loops it does not depend on, takes the grid's sines and cosines once,
 * and passes over poses that surely cannot win. Every lesson's hands must come out EXACTLY as before: this test
 * holds the new search to the original one (kept below, verbatim) on thousands of hands, number for number.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  handFrame,
  LIMITS,
  reachThumb,
  THUMB_REST,
  thumbJoints,
  thumbTipForTest,
  type HandFrame,
  type ThumbPose,
  type V3,
} from '../src/screens/lab/miking/lessons/shared/players/handModel.ts';

// ── the original search (handModel.ts before 2026-12-10), verbatim but for its names ──
const add = (a: V3, b: V3): V3 => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
const sub = (a: V3, b: V3): V3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const len = (a: V3) => Math.hypot(a.x, a.y, a.z);
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));
void add;

function reachThumbOriginal(f: HandFrame, target: V3, from: ThumbPose = THUMB_REST): { pose: ThumbPose; miss: number } {
  const err = (p: ThumbPose) => len(sub(thumbJoints(f, p).joints[3], target));
  let start = from;
  let e0 = err(from);
  for (let a = -0.2; a <= 1.41; a += 0.2)
    for (let b = -0.3; b <= 1.46; b += 0.25)
      for (let m = 0; m <= 1.06; m += 0.35)
        for (let q = 0; q <= 1.41; q += 0.35) {
          const p = { yaw: a, pitch: b, mcp: m, ip: q };
          const e = err(p) + 0.5 * (Math.abs(a - from.yaw) + Math.abs(b - from.pitch));
          if (e < e0) {
            e0 = e;
            start = p;
          }
        }
  return refineThumbOriginal(f, target, start);
}

function refineThumbOriginal(f: HandFrame, target: V3, from: ThumbPose): { pose: ThumbPose; miss: number } {
  const err = (p: ThumbPose) => len(sub(thumbJoints(f, p).joints[3], target));
  let best = { ...from };
  let e = err(best);
  const steps = [0.3, 0.15, 0.07, 0.03, 0.012];
  for (const s of steps) {
    for (let it = 0; it < 30; it++) {
      let moved = false;
      for (const key of ['yaw', 'pitch', 'mcp', 'ip'] as const) {
        for (const dd of [s, -s]) {
          const p = { ...best, [key]: best[key] + dd };
          p.yaw = clamp(p.yaw, -0.2, 1.4);
          p.pitch = clamp(p.pitch, -0.35, 1.45);
          p.mcp = clamp(p.mcp, LIMITS.thumbMcp[0], LIMITS.thumbMcp[1]);
          p.ip = clamp(p.ip, LIMITS.thumbIp[0], LIMITS.thumbIp[1]);
          const ee = err(p);
          if (ee < e - 1e-4) {
            best = p;
            e = ee;
            moved = true;
          }
        }
      }
      if (!moved) break;
    }
  }
  return { pose: best, miss: e };
}

// ── random hands (seeded, so a failure repeats) ──
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function randomCase(r: () => number): { f: HandFrame; target: V3; from?: ThumbPose } {
  const v = (k: number) => ({ x: (r() - 0.5) * k, y: (r() - 0.5) * k, z: (r() - 0.5) * k });
  const f = handFrame(v(600), v(2), v(2), v(2));
  // targets: most within the thumb's reach of its base (where the lessons put them), some beyond it
  const cmc = thumbJoints(f, THUMB_REST).joints[0];
  const reach = r() < 0.8 ? 30 + r() * 90 : 100 + r() * 300;
  const d = v(2);
  const dl = Math.hypot(d.x, d.y, d.z) || 1;
  const target = { x: cmc.x + (d.x / dl) * reach, y: cmc.y + (d.y / dl) * reach, z: cmc.z + (d.z / dl) * reach };
  const from = r() < 0.3 ? { yaw: r() * 1.4, pitch: r() * 1.4 - 0.2, mcp: r(), ip: r() } : undefined;
  return { f, target, from };
}

test('the thumb pad the searches take is the drawn thumb’s pad, number for number', () => {
  const r = rng(11);
  for (let i = 0; i < 20000; i++) {
    const { f } = randomCase(r);
    const p = { yaw: r() * 1.8 - 0.3, pitch: r() * 1.9 - 0.4, mcp: r() * 1.1, ip: r() * 1.6 - 0.2 };
    assert.deepEqual(thumbTipForTest(f, p), thumbJoints(f, p).joints[3]);
  }
});

test('reachThumb finds exactly the pose and miss of the original search', () => {
  const r = rng(2026);
  let tOld = 0;
  let tNew = 0;
  const N = 1500;
  for (let i = 0; i < N; i++) {
    const { f, target, from } = randomCase(r);
    let t = performance.now();
    const a = reachThumbOriginal(f, target, from);
    tOld += performance.now() - t;
    t = performance.now();
    const b = reachThumb(f, target, from);
    tNew += performance.now() - t;
    assert.ok(Object.is(b.miss, a.miss), `case ${i}: miss ${b.miss} ≠ ${a.miss}`);
    for (const k of ['yaw', 'pitch', 'mcp', 'ip'] as const) assert.ok(Object.is(b.pose[k], a.pose[k]), `case ${i}: ${k} ${b.pose[k]} ≠ ${a.pose[k]}`);
  }
  console.log(`thumb search, ${N} hands: original ${tOld.toFixed(0)} ms, now ${tNew.toFixed(0)} ms (${(tOld / tNew).toFixed(1)}× faster)`);
});
