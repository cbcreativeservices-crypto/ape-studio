/**
 * Electronics Workbench lab, Lesson 7 (signal tracing): where everything sits. Pure, node-loadable. Builder BENCH-B,
 * 2026-12-14 (pass 2).
 *
 * TWO PANELS, top to bottom:
 *   'drawing' (`ew.07.drawing`)  1. the chain (kit BlocksPanel): G (sub "1 kHz"), ATTEN, GAIN (sub "9 V", its
 *                                   supply), OUTPUT; TP1 to TP4 after G and after each stage; the probe on
 *                                   its test point; the stage FOUND IT names drawn lit. The fault is never drawn.
 *                                2. the LEVEL row (React Native words, no canvas): under each test point, what the
 *                                   healthy chain should read there with the present TOOL ("0.71 V RMS" with the
 *                                   scope, "4.5 V DC" with the meter), at the test point's own x.
 *                                3. the instrument TOOL names: the kit ScopePanel or the kit MeterPanel.
 *   'record' (`ew.07.record`)    the RECORD: a heading line (TP, TOOL, SHOULD READ, READS), then every reading
 *                                taken in the present job, newest first, as many as fit (React Native words, no
 *                                canvas).
 * Least heights at text scale 1, each proved by the pass-2 test at NARROW_PANEL_W (338) and PHONE_PANEL_W (353) wide,
 * clear at every height from the least one up to 300:
 *   the chain   BLOCKS_MIN_H_07 (one row of blocks);
 *   the levels  LEVEL_ROW_H_07 (one line of 9 pt words);
 *   the scope   SCOPE_MIN_H_07 (every division at least SCOPE.MIN_DIV), the meter METER_MIN_H_07 (the value at
 *               METER.VALUE_MIN_FS or more);
 *   the record  RECORD_MIN_H_07 (three lines: the heading, the newest reading, and the line that counts the
 *               earlier readings not shown).
 * With the meter: 52 + 15 + 151 + 42 = 260 points; with the scope 52 + 15 + 114 + 42 = 223. On a 365 dp glass the
 * drawing is given max(260, 255.5) (bench/stageFit.ts sceneFloor), so neither view scrolls there.
 * The stage boxes say ATTEN, GAIN and OUTPUT (BLOCK_WORD_07): the full names wrapped the chain onto two rows at 353.
 */
import { blocksLayout, LBL_LINE, mkLabel, pt, type BlockSpec, type LabelBox, type TapSpec } from '../art/panels/geometry.ts';
import type { RecordRow07, Scene07 } from './lesson07Model.ts';

export const BLOCKS_MIN_H_07 = 52;
export const SCOPE_MIN_H_07 = 114;
export const METER_MIN_H_07 = 151;
/** The level row: one line of 9 pt words and 1 point above and below (× ts). */
export const LEVEL_FS_07 = 9;
export const LEVEL_PAD_07 = 1;
export const LEVEL_ROW_H_07 = 15;
/** The record: 9 pt words, 1.3 lines, 2 points of padding (× ts) inside a 1 dp border. */
export const RECORD_FS_07 = 9;
export const RECORD_LINE_07 = 1.3;
export const RECORD_PAD_07 = 2;
export const RECORD_BORDER_07 = 1;
export const RECORD_MIN_H_07 = 42;
/** The record's four columns share its inner width in these parts (the bench lays them out with flex). */
export const RECORD_COLS_07 = { tp: 2, tool: 5, predicted: 4, read: 4 } as const;

/** Each record column's width for a record `w` wide at text scale ts. */
export function recordColumns07(w: number, ts: number): { tp: number; tool: number; predicted: number; read: number } {
  const inner = w - 2 * RECORD_BORDER_07 - 2 * RECORD_PAD_07 * ts;
  const C = RECORD_COLS_07;
  const unit = inner / (C.tp + C.tool + C.predicted + C.read);
  return { tp: C.tp * unit, tool: C.tool * unit, predicted: C.predicted * unit, read: C.read * unit };
}

/** The words inside the stage boxes: short enough for all four blocks and four test points on ONE row at
 *  NARROW_PANEL_W (338); the KEY's Box line names each one in full. */
export const BLOCK_WORD_07: Readonly<Record<Scene07['stages'][number]['id'], string>> = { attenuator: 'ATTEN', gain_stage: 'GAIN', output: 'OUTPUT' };

/** The chain as the kit draws it. */
export function chain07(scene: Scene07): { blocks: BlockSpec[]; taps: TapSpec[]; active?: string; probeAt: string } {
  const blocks: BlockSpec[] = [
    { id: 'g', label: 'G', sub: scene.generator.freq },
    ...scene.stages.map((s) => (s.id === 'gain_stage' ? { id: s.id, label: BLOCK_WORD_07[s.id], sub: scene.supply } : { id: s.id, label: BLOCK_WORD_07[s.id] })),
  ];
  const taps: TapSpec[] = scene.testPoints.map((t, i) => ({ id: t.id, after: i, label: t.label }));
  const named = scene.found?.answer;
  const active = named && scene.stages.some((s) => s.id === named) ? named : undefined;
  return { blocks, taps, ...(active ? { active } : {}), probeAt: scene.probeAt };
}

/** The level row's height at text scale ts (one line per row of blocks). */
export function levelRowH07(ts: number, rows = 1): number {
  return rows * (LBL_LINE * pt(LEVEL_FS_07, ts)) + 2 * LEVEL_PAD_07 * ts;
}

/** The words of the level row, each centered under its test point (kept inside the panel), in the row's own
 *  coordinates; the chain is laid out at `blocksH` exactly as the BlocksPanel above it lays itself out. */
export function levelWords07(scene: Scene07, w: number, blocksH: number, ts: number): { labels: LabelBox[]; h: number } {
  const c = chain07(scene);
  const L = blocksLayout(w, blocksH, ts, c.blocks, c.taps);
  const fs = pt(LEVEL_FS_07, ts);
  const lineH = LBL_LINE * fs;
  const pad = LEVEL_PAD_07 * ts;
  const ys = [...new Set(L.taps.map((t) => t.at.y))].sort((a, b) => a - b);
  const labels: LabelBox[] = [];
  for (const t of L.taps) {
    const tp = scene.testPoints.find((p) => p.id === t.id);
    if (!tp) continue;
    const text = scene.tool === 'scope' ? `${tp.predictRms} RMS` : `${tp.predictDc} DC`;
    const cy = pad + (ys.indexOf(t.at.y) + 0.5) * lineH;
    const probe = mkLabel(`level_${t.id}`, 'level', text, t.at.x, cy, fs, 'label', 'center');
    const edge = 2 * ts;
    const label =
      probe.box.x < edge
        ? mkLabel(probe.id, 'level', text, edge, cy, fs, 'label', 'left')
        : probe.box.x + probe.box.w > w - edge
          ? mkLabel(probe.id, 'level', text, w - edge, cy, fs, 'label', 'right')
          : probe;
    labels.push(label);
  }
  return { labels, h: levelRowH07(ts, ys.length) };
}

/** The drawing panel's least height at text scale 1. */
export function drawingMinH07(tool: Scene07['tool']): number {
  return BLOCKS_MIN_H_07 + LEVEL_ROW_H_07 + (tool === 'scope' ? SCOPE_MIN_H_07 : METER_MIN_H_07);
}

/** The drawing panel's height `h` shared out: the level row keeps its own height, the chain and the instrument
 *  share the rest in proportion to their least heights. */
export function drawingHeights07(tool: Scene07['tool'], h: number, ts: number): { blocks: number; level: number; tool: number } {
  const level = levelRowH07(ts);
  const instMin = tool === 'scope' ? SCOPE_MIN_H_07 : METER_MIN_H_07;
  const rest = Math.max(0, h - level);
  const blocks = (rest * BLOCKS_MIN_H_07) / (BLOCKS_MIN_H_07 + instMin);
  return { blocks, level, tool: rest - blocks };
}

export type RecordLine07 = { key: string; tp: string; tool: string; predicted: string; read: string };

/** The record's lines for a panel `h` tall: the heading, then the readings newest first, as many as fit; when
 *  some do not fit, the last line says how many earlier readings are not shown. */
export function recordLines07(rows: readonly RecordRow07[], h: number, ts: number): { lines: RecordLine07[]; hidden: string; fs: number; lineH: number; pad: number } {
  const fs = pt(RECORD_FS_07, ts);
  const lineH = RECORD_LINE_07 * fs;
  const pad = RECORD_PAD_07 * ts;
  const room = Math.max(1, Math.floor((h - 2 * RECORD_BORDER_07 - 2 * pad + 0.01) / lineH) - 1);
  const newest = rows.map((r, i) => ({ r, i })).reverse();
  const fits = newest.length <= room ? newest.length : Math.max(0, room - 1);
  const lines = newest.slice(0, fits).map(({ r, i }) => ({ key: `row${i}`, tp: r.tp, tool: r.wave ? `${r.tool}, ${r.wave}` : r.tool, predicted: r.prediction, read: r.reading }));
  const k = newest.length - fits;
  const hidden = k > 0 ? `${k} EARLIER ${k === 1 ? 'READING' : 'READINGS'} NOT SHOWN` : '';
  return { lines, hidden, fs, lineH, pad };
}

/** The record's heading words. */
export const RECORD_HEAD_07 = { tp: 'TP', tool: 'TOOL', predicted: 'SHOULD READ', read: 'READS' } as const;
