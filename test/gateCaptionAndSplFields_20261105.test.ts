/** Owner 2026-11-05: Pink Noise has its own Gate caption; mic and speaker SPL fields use the -20 dB floor. */
// wording updated 2026-12-25, owner "Approve all"
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

const read = (p: string) => readFileSync(new URL(`../src/screens/lab/${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

describe('owner decisions 2026-11-05', () => {
  it('Gate lab: Pink Noise has its own caption line, and so does the CLICK', () => {
    const c = read('fxLabConfigs.tsx');
    // 2026-12-04 (Gate guide): the lab has three sources now, so each one's line is picked in captionExtra
    // (by what the source IS), after one caption that is true on all three. Pink Noise still has its own words.
    assert.match(c, /: 'PINK NOISE: a hiss whose level keeps moving a little\. With THRESH at −30 dB, RLS at 20 ms and HOLD at 0 ms the gate opens and closes over and over \(chatter\)\. HOLD 300 ms stops it\.',/);
    // owner 2026-12-25, "Approve all": GR PEAK now follows the sentence it belongs to
    assert.match(c, /\? 'CLICK: 5 ms long with silence after it, so there is nothing quiet to turn down\. This gate takes a moment to open, and the click is over before it is fully open, so the click comes out quieter\. GR PEAK shows how much quieter\. At THRESH −24 dB or higher, the click ends before the gate opens at all\. Choose SOUND EVENT 1 kHz to see RANGE, HOLD and RLS work\.'/);
    // the per-source caption is still there for any lab that wants one
    assert.match(read('FxLabScreen.tsx'), /config\.exploreCaptionBySource\?\.\[sources\[sourceIdx\]\?\.label\] \?\? config\.exploreCaption/);
  });
  for (const f of ['micsRf.ts', 'speakers.ts', 'speakersAdv.ts']) {
    it(`${f}: SPL inputs carry the floor`, () => {
      const s = read(`calc/workspaces/${f}`);
      assert.match(s, /\.\.\.SPL_INPUT_RANGE/);
      assert.doesNotMatch(s, /SPL_FIELD_RANGE/);
    });
  }
});
