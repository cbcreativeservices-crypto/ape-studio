/**
 * GLOSSARY SEARCH: "7.1" (owner 2026-12-11: "searching for 7.1 gave no results
 * in the glossary. we can't have that").
 *
 * Two causes, both fixed:
 *  A. The owner's search ran inside a NARROWED list (a topic, Bookmarks,
 *     Custom, Recent, Equations) and never went back to All, so "No results".
 *     Owner: "have a pop up to ask where to search". The first character typed
 *     in a narrowed list now asks "Search where?" (ALL TERMS / ONLY <list>),
 *     and a narrowed "No results" offers SEARCH ALL TERMS.
 *  B. Even in All, a short query with a "." matched only at the START of a
 *     name: "2.0" found nothing (MIDI 2.0, USB Audio Class 2.0…), "7.1" missed
 *     "5.1 / 7.1 Surround Sound", "5.1" missed "Surround/5.1 mode". 41 names on
 *     the server (2026-12-11 read) carried a dotted number mid-name. Spacing
 *     variants ("7. 1", "7,1", "24 bit", 1/4 inch, a shared link's "7-1") now
 *     get a second chance (rank 4).
 *
 * The names below are real glossary rows / "Also called" names, read from the
 * server 2026-12-11 (read-only), except the three marked FIXTURE.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import ts from 'typescript';
import { lowerNames, matchTermOrAlias } from '../src/features/glossary/alsoCalled.ts';

const SCREEN = readFileSync(new URL('../src/screens/glossary/GlossaryScreen.tsx', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const between = (src: string, a: string, b: string) => {
  const i = src.indexOf(a);
  assert.ok(i >= 0, `marker not found: ${a}`);
  const j = src.indexOf(b, i + a.length);
  assert.ok(j >= 0, `end marker not found: ${b}`);
  return src.slice(i, j);
};
const code = between(SCREEN, 'const SUBSTRING_MIN_LEN', '/** Everyday English words');
const js = ts.transpileModule(code, { compilerOptions: { target: ts.ScriptTarget.ES2020 } }).outputText;
/** The Glossary's real searchRank, lifted from the screen (as perfGlossary does). */
const searchRank = new Function(`${js}; return searchRank;`)() as (t: string, q: string) => number;

type Card = { term: string; also_called: string[] };
const CARDS: Card[] = [
  { term: '5.1 / 7.1 Surround Sound', also_called: [] },
  { term: '7.1 re-render', also_called: [] },
  { term: '7.1 Surround', also_called: [] },
  { term: '7.1 surround sound', also_called: [] },
  { term: '7.1.2 bed', also_called: [] },
  { term: '7.1.4 monitoring', also_called: [] },
  { term: '9.1.6 monitoring', also_called: [] },
  { term: '5.1 Surround', also_called: [] },
  { term: '5.1.4 monitoring', also_called: [] },
  { term: 'Surround/5.1 mode', also_called: [] },
  { term: 'MIDI 2.0', also_called: [] },
  { term: 'Network MIDI 2.0', also_called: [] },
  { term: 'USB Audio Class 2.0', also_called: [] },
  { term: 'Podcasting 2.0', also_called: [] },
  { term: '+4 dBu', also_called: [] },
  { term: 'Line Level (+4 dBu)', also_called: [] },
  { term: 'Reference level select (+4/-10)', also_called: [] },
  { term: '1/4-inch TRS', also_called: ['1/4" TRS'] },
  { term: '1/4-inch TS', also_called: ['1/4" TS'] },
  { term: 'Jack Connector (1/4-inch Connector)', also_called: [] },
  { term: 'Why nominal 24-bit recording does not provide 24 usable bits', also_called: [] },
  { term: 'Pad -18 dB', also_called: [] },
  { term: 'XLR Connector', also_called: [] },
  { term: 'Bit Depth', also_called: [] },
  { term: 'Sample Rate', also_called: ['sampling frequency', 'sampling rate'] },
  // FIXTURES — names the glossary does not carry today (asked of Comp A in
  // Downloads/2026-12-11_FOR_COMP_A_GLOSSARY_SEARCH_NUMBERS.zip). They prove
  // the app finds them the moment the server adds them.
  { term: '48 kHz', also_called: [] },
  { term: 'XLR-3', also_called: ['3-pin XLR'] },
  { term: '−18 dBFS', also_called: [] },
  // Look-alikes a number search must NOT drag in.
  { term: '17.1 kHz', also_called: [] },
  { term: '12.0 dB headroom', also_called: [] },
  { term: 'Apple Lossless', also_called: [] },
];

/** The screen's search, end to end: term OR other name, then rank, ties A–Z. */
function search(qRaw: string): string[] {
  const q = qRaw.trim().toLowerCase();
  return CARDS.map((c) => ({ c, r: matchTermOrAlias(searchRank(c.term.toLowerCase(), q), c.also_called, lowerNames(c.also_called), q, searchRank).rank }))
    .filter((x) => x.r < 99)
    .sort((a, b) => a.r - b.r || a.c.term.localeCompare(b.c.term))
    .map((x) => x.c.term);
}
const has = (q: string, ...want: string[]) => {
  const got = search(q);
  for (const w of want) assert.ok(got.includes(w), `"${q}" should find "${w}" — got ${JSON.stringify(got)}`);
  return got;
};
const lacks = (q: string, ...not: string[]) => {
  const got = search(q);
  for (const w of not) assert.ok(!got.includes(w), `"${q}" must not find "${w}" — got ${JSON.stringify(got)}`);
};

describe('B. number-style names are found anywhere in the name', () => {
  it('7.1 finds every 7.1 card, the 5.1 / 7.1 one included, and the exact ones first', () => {
    const got = has('7.1', '7.1 Surround', '7.1 surround sound', '7.1 re-render', '7.1.2 bed', '7.1.4 monitoring', '5.1 / 7.1 Surround Sound');
    assert.equal(got.at(-1), '5.1 / 7.1 Surround Sound', 'a mid-name match ranks after the names that start with 7.1');
    lacks('7.1', '17.1 kHz');
  });
  it('5.1, 7.1.4 and 9.1.6', () => {
    has('5.1', '5.1 Surround', '5.1.4 monitoring', 'Surround/5.1 mode', '5.1 / 7.1 Surround Sound');
    assert.deepEqual(search('7.1.4'), ['7.1.4 monitoring']);
    assert.deepEqual(search('9.1.6'), ['9.1.6 monitoring']);
  });
  it('2.0 finds MIDI 2.0 and friends (it found nothing before)', () => {
    has('2.0', 'MIDI 2.0', 'Network MIDI 2.0', 'USB Audio Class 2.0', 'Podcasting 2.0');
    lacks('2.0', '12.0 dB headroom');
  });
  it('+4 dBu, 24-bit, 1/4"', () => {
    const got = has('+4 dBu', '+4 dBu', 'Line Level (+4 dBu)');
    assert.equal(got[0], '+4 dBu');
    has('24-bit', 'Why nominal 24-bit recording does not provide 24 usable bits');
    has('24 bit', 'Why nominal 24-bit recording does not provide 24 usable bits');
    has('1/4"', '1/4-inch TRS', '1/4-inch TS', 'Jack Connector (1/4-inch Connector)');
    has('1/4 inch', '1/4-inch TRS');
  });
  it('the way phones and links type it: "7. 1", "7,1", a shared link\'s "7 1 surround"', () => {
    has('7. 1', '7.1 Surround');
    has('7,1', '7.1 Surround');
    has('7 1 surround', '7.1 Surround', '7.1 surround sound');
  });
  it('48k, XLR-3 and -18 dBFS are found once the glossary carries them (FIXTURES)', () => {
    has('48k', '48 kHz');
    has('XLR-3', 'XLR-3');
    has('-18 dBFS', '−18 dBFS');
    lacks('-18 dBFS', 'Pad -18 dB');
  });
  it('word searches rank exactly as before: SSL still never finds Apple Lossless', () => {
    lacks('ssl', 'Apple Lossless');
    assert.deepEqual(search('-'), []);
  });
});

describe('A. a search in a narrowed list asks where to search', () => {
  it('the first character typed in a narrowed list raises "Search where?"', () => {
    const fn = between(SCREEN, 'const askWhereToSearch = () => {', '\n  };\n');
    assert.match(fn, /filter === 'topic' \? selTopicId != null : filter !== 'all'/);
    assert.match(fn, /confirmDialog\(SEARCH_WHERE_TITLE, searchWhereBody\(where\), SEARCH_WHERE_ALL, searchAllTerms/);
    assert.match(fn, /cancelText: searchWhereOnly\(where\)/);
    const change = between(SCREEN, 'const onSearchChange = (text: string) => {', '\n  };\n');
    assert.match(change, /if \(!text\.trim\(\)\) askedWhereRef\.current = false;\n\s*else if \(!search\.trim\(\) && !askedWhereRef\.current\) askWhereToSearch\(\);/);
    assert.match(between(SCREEN, 'const clearSearch = () => {', '\n  };\n'), /askedWhereRef\.current = false;/);
  });
  it('ALL TERMS switches the list to All and closes the topic picker', () => {
    const fn = between(SCREEN, 'const searchAllTerms = () => {', '\n  };\n');
    assert.match(fn, /setFilter\('all'\);/);
    assert.match(fn, /setTopicPickerOpen\(false\);/);
  });
  it('a narrowed "No results" offers SEARCH ALL TERMS instead of a dead end', () => {
    assert.match(SCREEN, /<StudioButton label=\{SEARCH_ALL_INSTEAD\} variant="secondary" small onPress=\{searchAllTerms\} \/>/);
    assert.match(SCREEN, /const SEARCH_WHERE_TITLE = 'Search where\?';/);
  });
});

describe('A2. no "Suggest as a new term" inside a narrowed list (Pixel check 2026-12-11)', () => {
  it('the suggestion shows only after a search of every term', () => {
    assert.match(
      SCREEN,
      /\{search\.trim\(\) && !\(filter === 'topic' \? selTopicId != null : filter !== 'all'\) \? \(\n\s*<Pressable\n\s*onPress=\{\(\) => sendFeedback\('term', search\.trim\(\), \{ screen: 'Glossary' \}\)\}/,
    );
  });
});
