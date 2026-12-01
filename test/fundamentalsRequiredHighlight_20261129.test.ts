/**
 * Learning Labs screen: the Audio Fundamentals card says plainly that it is
 * required for every certificate and program (owner 2026-11-29: "I want the
 * top Audio Fundamentals lab container more highlighted and user aware that
 * that is the required part for all certificates and academy programs").
 * Owner picked: blue like the lab menus + the "counts toward all" line.
 *
 * Pins: the exact wording, that it is shown to everyone (no tier branch — it
 * is a fact, not marketing), the blue frame / band / pill, the spoken label,
 * that the old small gold chip is gone, and that the claim stays true (the
 * product rule in labRequirements.ts and the Lab Requirements sheet agree).
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const SRC = read('src/screens/lab/AudioLearningScreen.tsx');

describe('Learning Labs: Audio Fundamentals REQUIRED highlight (2026-11-29)', () => {
  it('the wording, exactly', () => {
    assert.match(SRC, /export const FUND_REQUIRED_HEADLINE = 'Required for every Academy certificate and program';/);
    assert.match(SRC, /export const FUND_REQUIRED_SUB = 'Finish each lab once and it counts toward all of them\.';/);
  });

  it('the band shows the headline and the line, for everyone (no tier branch)', () => {
    assert.match(SRC, /<View style=\{styles\.requiredBand\}>[\s\S]*?\{FUND_REQUIRED_HEADLINE\.toUpperCase\(\)\}[\s\S]*?\{FUND_REQUIRED_SUB\}/);
    const band = SRC.slice(SRC.indexOf('<View style={styles.requiredBand}>'), SRC.indexOf('<View style={styles.cardHead}>'));
    assert.doesNotMatch(band, /locked|gate|upsell|resolved/);
  });

  it('a REQUIRED pill sits by the title', () => {
    assert.match(SRC, /<Text style=\{styles\.cardTitle\}>Audio Fundamentals<\/Text>\s*<Text style=\{styles\.requiredPill\}>REQUIRED<\/Text>/);
  });

  it('the whole card wears the lab menus\' blue frame; the band is blue', () => {
    assert.match(SRC, /styles\.cardFree, styles\.cardRequired, pressed && styles\.cardPressed/);
    assert.match(SRC, /cardRequired: \{ borderWidth: 2, borderColor: colors\.blue \}/);
    assert.match(SRC, /requiredBand: \{[\s\S]*?backgroundColor: 'rgba\(47,155,255,\.22\)'[\s\S]*?borderBottomColor: colors\.blue/);
    assert.match(SRC, /requiredPill: \{[\s\S]*?color: colors\.blue,[\s\S]*?borderColor: colors\.blue/);
    // Same blue as the lab menus' REQUIRED marks.
    assert.match(read('src/theme/tokens.ts'), /blue: '#2f9bff'/);
  });

  it('screen readers hear it too', () => {
    assert.match(SRC, /accessibilityLabel=\{`Audio Fundamentals\. \$\{FUND_REQUIRED_HEADLINE\}\. \$\{FUND_REQUIRED_SUB\} /);
  });

  it('the old small gold chip is gone (one message, not two)', () => {
    assert.doesNotMatch(SRC, /FUND_CERT|certNote|certText/);
  });

  it('no platform branch: the same on iOS, Android and web', () => {
    assert.doesNotMatch(SRC, /Platform\./);
  });

  it('text is at least 9 pt', () => {
    for (const m of SRC.matchAll(/fontSize: ([\d.]+)/g)) assert.ok(Number(m[1]) >= 9, m[0]);
  });

  it('Advanced card SHOWCASE: purple frame, clear photo window, subject chips', () => {
    assert.match(SRC, /styles\.cardMember, styles\.cardShowcase, pressed && styles\.cardPressed/);
    assert.match(SRC, /cardShowcase: \{ borderWidth: 2, borderColor: '#b45bff' \}/);
    assert.match(SRC, /<View style=\{styles\.photoWindow\} \/>/);
    // The art's subject is on its right half: pinned right, never a centred crop.
    assert.match(SRC, /trainArt: \{ position: 'absolute', top: 0, right: 0, height: 300, aspectRatio: 1290 \/ 726 \}/);
    assert.match(SRC, /export const TRAIN_CHIPS = \['Mixing', 'Miking', 'EQ', 'Dynamics', 'Synthesis', 'Live Sound', 'Game Audio', 'Ear Training'\] as const;/);
    assert.match(SRC, /\{TRAIN_CHIPS\.map\(\(c\) => \(/);
  });

  it('every chip names a real Training category (never promise what is not there)', () => {
    const cat = read('src/screens/lab/labCatalog.ts');
    const full: Record<string, string> = {
      Mixing: 'Mixing', Miking: 'Miking Techniques', EQ: 'Equalization', Dynamics: 'Dynamics',
      Synthesis: 'Synthesis & Sound Design', 'Live Sound': 'Live Sound Reinforcement',
      'Game Audio': 'Game Audio', 'Ear Training': 'Ear Training',
    };
    const chips = /TRAIN_CHIPS = \[([^\]]*)\]/.exec(SRC)![1].match(/'([^']+)'/g)!.map((x) => x.slice(1, -1));
    assert.equal(chips.length, 8);
    for (const c of chips) {
      const name = full[c];
      assert.ok(name, `chip ${c} has no mapping`);
      const re = new RegExp(`name: '${name.replace(/[&]/g, '\\$&')}'[\\s\\S]{0,400}?section: 'training'|section: 'training'[\\s\\S]{0,400}?name: '${name}'`);
      assert.match(cat, re, `${c} → ${name} is a training category`);
    }
  });

  it('the membership line is for guests only (no selling to members)', () => {
    assert.match(SRC, /export const TRAIN_GUEST_LINE = 'Academy membership opens every one of them\.';/);
    assert.match(SRC, /\{locked \? <Text style=\{styles\.guestLine\}>\{TRAIN_GUEST_LINE\}<\/Text> : null\}/);
    assert.match(SRC, /const locked = gate === 'locked';/);
  });

  it('the claim stays true: every Fundamentals lab is required for every credential', () => {
    assert.match(read('src/data/labRequirements.ts'), /required for every credential, no exceptions/);
    assert.match(read('src/components/LabRequirementsSheet.tsx'), /Required for every certificate and program\. Complete a lab once and it counts toward all of them\./);
    assert.match(read('src/features/lab/requiredLabsCore.ts'), /every Audio Fundamentals lab \(af_ key\) is required for\s*\*\s*every credential/);
  });
});
