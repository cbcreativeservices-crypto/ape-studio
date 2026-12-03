// Rulings fix round, labsSound checker C (2026-12-02): LabChip gains an
// ADDITIVE `disabled` prop, drawn like DockButton's (dimmed 0.45, Pressable
// disabled, announced as disabled, no haptic), and the three reason-chips use
// it while keeping their reason labels: DJ capstone TALK NOW, Harmonograph
// RATIO, Cymatics Sweep (Plate, Liquid, Membrane).
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const read = (p: string) => readFileSync(join(import.meta.dirname, '..', p), 'utf8').replace(/\r\n/g, '\n');
const LAB = 'src/screens/lab';

function labChipSource(): string {
  const s = read(`${LAB}/LabShell.tsx`);
  const start = s.indexOf('export function LabChip(');
  assert.ok(start >= 0, 'LabChip found');
  const end = s.indexOf('\nexport function ', start + 10);
  return s.slice(start, end > 0 ? end : undefined);
}

describe('LabChip: an additive `disabled` prop like DockButton', () => {
  it('optional prop; dimmed, Pressable disabled, announced; unset = live as before', () => {
    const c = labChipSource();
    assert.match(c, /\n  disabled\?: boolean;/);
    assert.match(c, /disabled && \{ opacity: 0\.45 \}/);
    assert.match(c, /disabled=\{!!disabled\}/);
    assert.match(c, /accessibilityState=\{\{ selected, disabled: !!disabled \}\}/);
    assert.match(c, /aria-disabled=\{!!disabled\}/);
    // the tap handler is still the caller's own onPress (no wrapper that could change a live chip)
    assert.match(c, /onPress=\{onPress\}/);
  });
  it('no haptic on a chip (disabled or not)', () => {
    assert.doesNotMatch(labChipSource(), /Haptics/);
  });
});

describe('the three reason-chips are disabled with their reason kept', () => {
  it('DJ capstone TALK NOW: disabled with no music, label says PLAY MUSIC FIRST', () => {
    const s = read(`${LAB}/dj/pages/p24Capstone.tsx`);
    assert.match(
      s,
      /<LabChip label=\{musicOn\(b\) \? '● TALK NOW' : 'TALK NOW · PLAY MUSIC FIRST'\} selected=\{false\} disabled=\{!musicOn\(b\)\} onPress=\{\(\) => \(musicOn\(getBooth\(\)\) \? announce\(lead\(\)\) : undefined\)\} compact \/>/,
    );
  });
  it('Harmonograph RATIO: a chip that would put OSC 2 under its floor is disabled, label OSC 1 TOO SLOW', () => {
    const s = read(`${LAB}/HarmonographLabScreen.tsx`);
    assert.match(s, /label=\{ratioFits\(r\) \? `\$\{r\.label\} \$\{r\.interval\}` : `\$\{r\.label\} · OSC 1 TOO SLOW`\}/);
    assert.match(s, /disabled=\{!ratioFits\(r\)\}/);
    assert.match(s, /if \(!ratioFits\(r\)\) return;/);
  });
  it('Cymatics Sweep: disabled with no drive (never while sweeping, so STOP stays live), label PLAY FIRST', () => {
    for (const f of ['Plate', 'Liquid', 'Membrane']) {
      const s = read(`${LAB}/cymatics/${f}StudioScreen.tsx`);
      assert.match(s, /PLAY FIRST/, f);
      assert.match(s, /selected=\{sweeping\} disabled=\{!sweeping && !driving\} onPress=\{\(\) => setSweeping\(\(s\) => \(s \? false : driving\)\)\}/, f);
    }
  });
});
