/**
 * Room Design, ADD TREATMENT (owner 2026-12-11): an item button is a TOGGLE
 * (a second tap takes the item out) and RESET TREATMENT, behind a confirm
 * popup, returns the room to its untreated state. The cause was the
 * double-tap guard in addKind / addTraps that kept the list unchanged when
 * the item was already there, so the buttons could only ever add.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { analyze, basstrapAt, defaultDesign, newId, type Treatment } from '../src/screens/lab/roomdesign/roomModel.ts';
import { clearTreatment, hasKind, RESET_TREATMENT, toggleKind, TOGGLE_KINDS } from '../src/screens/lab/roomdesign/treatmentToggle.ts';

const src = readFileSync(new URL('../src/screens/lab/roomdesign/modules/modTreatment.tsx', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');

const cloud = (): Treatment => ({ id: newId('tr'), kind: 'cloud', x: 2, y: 2, width: 1.2, height: 1.2, thickness: 0.1, z: 2.25, enabled: true });
const rug = (): Treatment => ({ id: newId('tr'), kind: 'rug', x: 2, y: 2.5, width: 1.6, height: 1.6, thickness: 0.01, z: 0, enabled: true });
const mid = (a: ReturnType<typeof analyze>) => a.rt60.find((b) => b.hz === 500)?.sabine;
const low = (a: ReturnType<typeof analyze>) => a.rt60.find((b) => b.hz === 125)?.sabine;
const treated = (a: ReturnType<typeof analyze>) => a.reflections.filter((r) => r.treatedBy).length;

describe('treatment toggle', () => {
  it('add → tap again → removed, and the readouts return to the bare room', () => {
    const d0 = defaultDesign();
    const bare = analyze(d0);
    const withCloud = { ...d0, treatment: toggleKind(d0.treatment, 'cloud', () => [cloud()]) };
    assert.equal(withCloud.treatment.length, 1);
    assert.ok(hasKind(withCloud.treatment, 'cloud'));
    assert.notEqual(mid(analyze(withCloud)), mid(bare), 'the cloud changes the 500 Hz decay');
    const off = { ...withCloud, treatment: toggleKind(withCloud.treatment, 'cloud', () => [cloud()]) };
    assert.equal(off.treatment.length, 0, 'the second tap takes the cloud out');
    const a = analyze(off);
    assert.equal(mid(a), mid(bare));
    assert.equal(low(a), low(bare));
    assert.equal(treated(a), treated(bare));
  });

  it('a second tap takes out only that kind and leaves the others in', () => {
    let ts: Treatment[] = [];
    ts = toggleKind(ts, 'cloud', () => [cloud()]);
    ts = toggleKind(ts, 'rug', () => [rug()]);
    ts = toggleKind(ts, 'cloud', () => [cloud()]);
    assert.deepEqual(ts.map((t) => t.kind), ['rug']);
  });

  it('bass traps go in as a set and come out as a set', () => {
    const d0 = defaultDesign();
    const traps = () => d0.room.vertices.map((_, i) => basstrapAt(d0.room, i));
    let ts = toggleKind([], 'basstrap', traps);
    assert.equal(ts.length, d0.room.vertices.length);
    ts = toggleKind(ts, 'basstrap', traps);
    assert.equal(ts.length, 0);
  });

  it('every ADD button kind is a toggle in the module', () => {
    for (const k of TOGGLE_KINDS) assert.match(code, new RegExp(`kindButton\\('[^']+', '${k}'`), `${k} button goes through kindButton`);
    // The add-only guard is gone from the kind buttons.
    assert.doesNotMatch(code, /setItems\(\(ts\) => \(ts\.some\(\(x\) => sameSpot\(x, t\)\) \? ts : \[\.\.\.ts, t\]\)\);\n\s*selectAdded\(t\);\n\s*\};\n\n\s*const bezel/);
  });
});

describe('reset treatment', () => {
  it('reset → the starting (untreated) room, with the room itself kept', () => {
    const d0 = defaultDesign();
    const bare = analyze(d0);
    const busy = { ...d0, treatment: [cloud(), rug(), basstrapAt(d0.room, 0), basstrapAt(d0.room, 1)] };
    assert.notEqual(mid(analyze(busy)), mid(bare));
    const r = clearTreatment(busy);
    assert.equal(r.treatment.length, 0);
    assert.deepEqual(r.room, d0.room);
    assert.deepEqual(r.layouts, d0.layouts);
    const a = analyze(r);
    assert.equal(mid(a), mid(bare));
    assert.equal(low(a), low(bare));
    assert.equal(treated(a), treated(bare));
  });

  it('asks first through the house confirm popup (never a raw Alert), as a destructive choice', () => {
    assert.match(code, /import \{ confirmDialog \} from '..\/..\/..\/..\/lib\/confirm';/);
    assert.match(code, /confirmDialog\(RESET_TREATMENT\.title, RESET_TREATMENT\.body, RESET_TREATMENT\.yes, \(\) => \{\n\s*update\(clearTreatment\);/);
    assert.match(code, /\{ destructive: true \}/);
    assert.doesNotMatch(code, /Alert\.alert/);
    assert.ok(RESET_TREATMENT.body.includes('Saved designs are not touched'));
  });
});
