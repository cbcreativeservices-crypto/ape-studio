/**
 * D99 (owner 2026-12-12): "In flashcard, after going to a term selected in the
 * ALL list, when closing it goes back to all and the term cannot be reviewed -
 * seeing the different definition sections".
 *
 * A term tapped in a list popup opened a two-section viewer (DEFINITION +
 * PLAIN ENGLISH); closing it returned to wherever the deck was. Now a term that
 * is in the deck opens AS ITS CARD: the deck moves to it, term face up, so every
 * section is a tap away and the deck stays there.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync('src/screens/study/FlashcardsScreen.tsx', 'utf8').replace(/\r\n/g, '\n');
const fn = src.slice(src.indexOf('const openTermFromList = useCallback('), src.indexOf('const closeLinkedTerm = useCallback('));

describe('D99 · a term picked from a list opens as its card when it is in the deck', () => {
  it('looks the term up in the deck BEFORE the viewer paths', () => {
    const deckAt = fn.indexOf('deck.findIndex((it) => it.id === id)');
    assert.ok(deckAt > 0, 'openTermFromList finds the term in the deck');
    assert.ok(deckAt < fn.indexOf('const local = (items ?? []).find('), 'the deck check comes first');
  });

  it('moves the deck to that card, term face up, with no viewer on top, and returns', () => {
    assert.match(
      fn,
      /if \(deckPos !== -1\) \{\s*setLinkedTerm\(null\);\s*revealedCurrent\.current = false;\s*setIdx\(deckPos\);\s*setLevel\(0\);\s*return;\s*\}/,
    );
  });

  it('closes the list first and re-reads the deck when it changes', () => {
    assert.ok(fn.indexOf('setTermList(null);') < fn.indexOf('deck.findIndex('));
    assert.match(fn, /\},\s*\[items, deck\],\s*\);/);
  });
});
