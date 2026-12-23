/**
 * The Pixel walk's second group, the 11 smaller guide findings (2026-12-13..15; owner 2026-12-23: "Fix before OTA 23").
 *
 *   C3   SOURCE tray, chips first: the slack goes under the chips, so picking SINE leaves no empty band over them.
 *   C4   A slider key left on the lane by an earlier card is not lit while the card names another control.
 *   G-B  A card squeezed by an open row keeps its whole instruction; the idle row waits.
 *   G-D  A scroll event that moved nothing never swallows the next tap on a chip (likely cause, not proven).
 *   C-A  "if its settings are closed" shows only when that row stands open.
 *   P-C  Phaser step 5 says how to come back when CENTER has gone past 1000 Hz.
 *   S-C  Stereo: a student who does step 4's task early is never asked to undo it.
 *   E-A / L-C / E-C / L-B  Readouts print "−", the CLICK key and chip agree, EQ's end card, Limiter's CEILING card.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('.') && !/\.[cm]?[jt]sx?$/.test(specifier)) {
      const candidate = new URL(specifier + '.ts', context.parentURL);
      if (existsSync(fileURLToPath(candidate))) return { url: candidate.href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const F = await import('../src/features/lab/walkthrough/flow.ts');
const RQ = await import('../src/features/lab/walkthrough/requires.ts');
const WF = await import('../src/features/lab/walkthrough/walkFocus.ts');
const T = await import('../src/screens/lab/fxClickTempo.ts');
const { fxWalkFor } = await import('../src/screens/lab/fxWalks.ts');
const { LAB_LESSONS } = await import('../src/features/lab/guidedLessons/content.ts');
const HOST = read('src/features/lab/walkthrough/WalkthroughHost.tsx');
const TRAY = read('src/screens/lab/rack/DockTray.tsx');
const RACK = read('src/screens/lab/rack/RackUnit.tsx');
const CONFIGS = read('src/screens/lab/fxLabConfigs.tsx');

describe('layout', () => {
  it('C3: the slack is above the body only while the text leads; under it once the chips lead', () => {
    const above = TRAY.indexOf('{overflows ? null : <View style={styles.slack} />}');
    const body = TRAY.indexOf('styles.bodyWrap');
    const below = TRAY.indexOf('{overflows ? <View style={styles.slack} /> : null}');
    assert.ok(above > 0 && above < body && body < below);
    assert.equal(TRAY.split('style={styles.slack}').length - 1, 2);
  });
  it('G-B: idling never takes the compact card away', () => {
    assert.match(HOST, /const compactOk = view\.kind === 'do' && !view\.notice && !showNext && hints\.every\(\(h\) => !h\);/);
  });
  it('G-D: only a list that moved counts as a scroll', () => {
    assert.match(TRAY, /if \(Math\.abs\(y - lastOffsetY\.current\) >= 1\) lastScrollAt\.current = Date\.now\(\);/);
  });
});

describe('C4: which slider key is lit while a card is up', () => {
  const card = (...keys: string[]) => ({ active: true, keys: new Set(keys) });
  it('no guide: always. A card: when it names the key, or the student tapped it', () => {
    assert.equal(WF.laneKeyLit({ active: false, keys: new Set() }, 'makeup', false), true);
    assert.equal(WF.laneKeyLit(card('thresh'), 'makeup', false), false);
    assert.equal(WF.laneKeyLit(card('makeup'), 'makeup', false), true);
    assert.equal(WF.laneKeyLit(card('thresh'), 'makeup', true), true);
  });
  it('wired: the rack asks it, a tap counts for the card it was made on, the host names each card', () => {
    assert.match(RACK, /laneKeyLit\(walkFocus, p\.anchor \?\? p\.id, tappedLane\?\.id === p\.id && tappedLane\.card === walkFocus\.card\)/);
    assert.match(RACK, /if \(walkFocus\.active\) setTappedLane\(\{ id: p\.id, card: walkFocus\.card \}\);/);
    assert.match(HOST, /!lowLight, `\$\{walk\.id\}:\$\{view\.kind\}:\$\{view\.at\}`\);/);
  });
});

describe('C-A: "if its settings are closed"', () => {
  const closed = () => false;
  it('dropped while the row is closed, kept while it is open', () => {
    const a = 'Tap MONO CHECK if its settings are closed, and pick OFF. Then tap PAN and pick L.';
    assert.equal(F.rowWords(a, closed), 'Tap MONO CHECK and pick OFF. Then tap PAN and pick L.');
    assert.equal(F.rowWords(a, (n) => n === 'MONO CHECK'), a);
    assert.equal(F.rowWords('Then tap PRE-DLY (PRE-DELAY) if its settings are closed, and pick 20 ms.', closed), 'Then tap PRE-DLY (PRE-DELAY) and pick 20 ms.');
    assert.equal(F.rowWords('tap SWEEP if its settings are closed, and in the DEPTH (SWEEP) row pick 50%', closed), 'tap SWEEP, and in the DEPTH (SWEEP) row pick 50%');
  });
  it('every line of every guide loses the phrase cleanly', () => {
    let n = 0;
    for (const lesson of Object.values(LAB_LESSONS) as { steps?: { do: string }[] }[]) {
      for (const s of lesson.steps ?? []) {
        if (!s.do.includes('if its settings are closed')) continue;
        n++;
        const said = F.rowWords(s.do, closed);
        assert.doesNotMatch(said, /settings are closed|,,| {2}|, and pick/, said);
      }
    }
    assert.ok(n > 10, `${n} lines`);
  });
  it('wired: the card, and the Guide me list', () => {
    assert.match(HOST, /lines: rawAsks\.restore\.lines\.map\(say\)/);
    assert.match(HOST, /lead: rawAsks\.doNow\.lead\.map\(say\), text: say\(rawAsks\.doNow\.text\)/);
    assert.match(read('src/features/lab/walkthrough/flow.ts'), /rowWords\(it\.step\.do, \(\) => false\)/);
  });
});

describe('P-C and S-C: past the mark, and ahead of the card', () => {
  const stepOf = (lab: string, id: string) => F.walkItems(fxWalkFor(lab)!).flatMap((i) => ('step' in i && i.step.id === id ? [i.step] : []))[0];
  it('P-C: CENTER at 1058 Hz is sent back to 1000 Hz; below it the step reads as written', () => {
    const s = stepOf('phaser', 'phaser.depth');
    const at = (center: number) => RQ.stepDoNow(s, { center, depthsweep: 0, res: 0.6, playing: true });
    assert.deepEqual(at(400).lead, []);
    assert.ok(at(400).text.startsWith('Drag the CENTER slider to 1000 Hz.'));
    assert.deepEqual(at(1058).lead, ['First, drag the CENTER slider back down to 1000 Hz.']);
    assert.doesNotMatch(at(1058).text, /Drag the CENTER slider to 1000 Hz/);
  });
  it('S-C: step 3 counts the moment it is met, and step 4 never asks for MONO CHECK ON or PAN CENTER', () => {
    const fold = stepOf('stereo', 'stereo.fold');
    const pan = stepOf('stereo', 'stereo.pan');
    for (const r of fold.requires ?? []) assert.ok(!/monocheck|pan/.test(JSON.stringify(r.rule)), 'its NOTICE holds nothing step 4 changes');
    for (const st of [{ monocheck: 1, pan: -1 }, { monocheck: 0, pan: 0 }, { monocheck: 0, pan: -1 }]) {
      const now = RQ.stepDoNow(pan, { width: 200, playing: true, ...st });
      assert.deepEqual(now.lead, []);
      assert.doesNotMatch(now.text, /pick (ON|CENTER)/);
    }
  });
});

describe('words', () => {
  it('E-A / L-C: EQ GAIN and Limiter CEILING print "−"', () => {
    assert.match(CONFIGS, /const minusSign = \(v: number \| string\): string => String\(v\)\.replace\('-', '−'\);/);
    assert.match(CONFIGS, /fader: \{ min: -45, max: -15, snap: Math\.round, format: \(v\) => `\$\{minusSign\(Math\.round\(v\)\)\} dB` \}/);
    for (const lab of ['eq', 'limiter']) assert.doesNotMatch(JSON.stringify((LAB_LESSONS as Record<string, { steps: unknown }>)[lab].steps), /-\d+ dB/);
  });
  it('L-C: the SOURCE key reads what its chip reads', () => {
    assert.equal(T.clickTempoShort(120), T.clickTempoLabel(120));
  });
  it('E-C: the EQ guide ends as the others do, with its own question count', () => {
    assert.equal(fxWalkFor('eq')!.endNext, 'Next: the CHECK tab has five questions on what you learned.');
    const c = read('src/features/lab/understandingChecks.ts');
    const eq = c.slice(c.indexOf('const EQ: readonly Q[]'));
    assert.equal((eq.slice(0, eq.indexOf('\n];')).match(/^ {4}id: '/gm) ?? []).length, 5);
  });
  it('L-B: the CEILING card says what the slider covers, not to drag it all the way', () => {
    assert.match(read('src/screens/lab/walks/limiterWalk.ts'), /CEILING is the level the limiter holds the sound down to\. Drag the slider: it goes from −45 to −15 dB\./);
  });
});
