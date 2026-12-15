// Owner answers 2026-12-15 (tap choices in chat), the lead's own changes.
// Each block names the question id from Downloads/2026-12-14_GROUNDING_SAFETY_AUDIT_QUESTIONS.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8').replace(/\r\n/g, '\n');

describe('C7: the STOP-WORK DECISION banner is one sentence in both labs', () => {
  const files = [
    'src/screens/lab/grounding/pages/DecisionCards.tsx',
    'src/screens/lab/safety/pages/BCardParts.tsx',
  ];
  for (const f of files) {
    it(`${f} carries the owner's banner and not the dropped second sentence`, () => {
      const src = read(f);
      assert.match(src, /<Text style=\{styles\.bannerText\}>A wrong answer here is a safety failure\.<\/Text>/);
      assert.doesNotMatch(src, /Each choice is explained, not just marked/);
    });
  }
});
