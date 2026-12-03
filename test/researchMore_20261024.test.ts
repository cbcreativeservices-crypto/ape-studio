/**
 * Research and learn more (owner 2026-10-24, build 39): a quiet button on the
 * glossary term page and the flashcard back opens Wikipedia / Google in the
 * phone's own browser. A stored article URL is used only when it is an English
 * Wikipedia article; the flashcard read of it can never fail the deck.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { googleImagesUrlFor, googleScholarUrlFor, googleUrlFor, searchPhraseFor, safeWikipediaUrl, wikipediaUrlFor } from '../src/features/research/researchUrls.ts';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('only an English Wikipedia article URL is ever used as stored', () => {
  assert.equal(safeWikipediaUrl('https://en.wikipedia.org/wiki/Phantom_power'), 'https://en.wikipedia.org/wiki/Phantom_power');
  assert.equal(safeWikipediaUrl('https://en.wikipedia.org/wiki/Microphone#Polar_patterns'), 'https://en.wikipedia.org/wiki/Microphone#Polar_patterns');
  for (const bad of [
    'https://en.m.wikipedia.org/wiki/X',
    'http://en.wikipedia.org/wiki/X',
    'https://de.wikipedia.org/wiki/X',
    'https://evil.example/wiki/X',
    'https://en.wikipedia.org/wiki/X?action=edit',
    'javascript:alert(1)',
    '',
    null,
    42,
  ]) {
    assert.equal(safeWikipediaUrl(bad), null, String(bad));
  }
});

test('Wikipedia: stored article first, else a search for the bare term; Google adds "audio"', () => {
  assert.equal(wikipediaUrlFor('Phantom power', 'https://en.wikipedia.org/wiki/Phantom_power'), 'https://en.wikipedia.org/wiki/Phantom_power');
  assert.equal(wikipediaUrlFor('AED', null), 'https://en.wikipedia.org/w/index.php?search=AED');
  assert.equal(wikipediaUrlFor('Gain & headroom', 'https://bad.example/x'), 'https://en.wikipedia.org/w/index.php?search=Gain%20%26%20headroom');
  assert.equal(googleUrlFor(' Phantom power '), 'https://www.google.com/search?safe=active&q=Phantom%20power%20audio');
  assert.equal(googleScholarUrlFor('Phantom power'), 'https://scholar.google.com/scholar?safe=active&q=Phantom%20power%20audio');
});

test('View images: Google Images with SafeSearch ON, opened directly', () => {
  assert.equal(
    googleImagesUrlFor('XLR connector'),
    'https://www.google.com/search?tbm=isch&safe=active&q=XLR%20connector%20audio',
  );
  const link = read('src/features/research/ResearchMoreLink.tsx');
  // (2026-10-26: the ↗ became the owner's browser-window icon, WebLinkIcon.)
  assert.match(link, />Research and learn more<\/Text>\s*<WebLinkIcon /);
  assert.match(link, />View images<\/Text>\s*<WebLinkIcon /);
  assert.doesNotMatch(link, /↗<\/Text>/);
  assert.match(link, /onPress=\{\(\) => openViewImages\(name, searchQuery\)\}/);
  assert.match(read('src/features/research/researchLinks.ts'), /export function openViewImages\(term: string, searchQuery\?: unknown\): void \{\s*const name = term\.trim\(\);\s*if \(name\) open\(googleImagesUrlFor\(name, searchQuery\), 'google\.com'\);/);
});

test('the popup is the owner-approved wording, opened in the system browser', () => {
  const s = read('src/features/research/researchLinks.ts');
  assert.match(s, /'Research and learn more',/);
  assert.match(s, /Keep exploring “\$\{name\}” — see pictures, history and other explanations\. These open in your browser, outside the Academy\./);
  assert.match(s, /'Wikipedia',/);
  assert.match(s, /\{ text: 'Google', onPress: \(\) => open\(googleUrlFor\(name, searchQuery\), 'google\.com'\) \}/);
  assert.match(s, /\{ text: 'Google Scholar', onPress: \(\) => open\(googleScholarUrlFor\(name, searchQuery\), 'scholar\.google\.com'\) \}/);
  assert.match(s, /cancelText: 'Not now'/);
  assert.match(s, /Linking\.openURL\(url\)/);
  assert.doesNotMatch(s, /expo-web-browser|openBrowserAsync/);
});

test('glossary term page and flashcard back carry it', () => {
  assert.match(read('src/screens/glossary/GlossaryScreen.tsx'), /<ResearchMoreLink\s+term=\{term \?\? ''\}\s+wikipediaUrl=/);
  const f = read('src/screens/study/FlashcardsScreen.tsx');
  assert.match(f, /\{soloReveal \|\| level !== 0 \? \(\s*<ResearchMoreLink\s+term=\{card\.term\}\s+wikipediaUrl=\{card\.wikipedia_url\}\s+searchQuery=\{card\.search_query\}\s+style=\{styles\.cardResearch\}\s+textStyle=\{styles\.cardReportText\}/);
});

test('the flashcard link read is separate and non-fatal (never in the study SELECT)', () => {
  const s = read('src/features/study/api.ts');
  const selects = [...s.matchAll(/\.select\(\s*'glossary_id, term, definition[^']*'/g)].map((m) => m[0]);
  assert.ok(selects.length >= 2);
  for (const sel of selects) assert.doesNotMatch(sel, /wikipedia_url/);
  assert.match(s, /select\('glossary_id, wikipedia_url, search_query'\)/);
  assert.match(s, /if \(\/wikipedia_url\|search_query\/\.test\(error\.message \?\? ''\)\) wikipediaColumnAbsent = true;\s*return items;/);
});

test('the shared dialog has an optional second choice, through the same answer guard', () => {
  const d = read('src/components/AppDialog.tsx');
  assert.match(d, /function resolve\(which: 'confirm' \| 'cancel' \| number\): void \{\s*\/\/[^\n]*\n[^\n]*\n\s*if \(current && Date\.now\(\) - shownAt < ANSWER_GUARD_MS\) return;/);
  assert.match(d, /\(req\.extras \?\? \[\]\)\.map\(\(x, i\) => \(/);
  const c = read('src/lib/confirm.ts');
  assert.match(c, /extras: opts\?\.extras,/);
});

test('Comp B search context: a stored plain phrase drives Google / Scholar / Images', () => {
  assert.equal(searchPhraseFor('Phantom', 'phantom power microphone'), 'phantom power microphone');
  assert.equal(googleUrlFor('Phantom', 'phantom power microphone'), 'https://www.google.com/search?safe=active&q=phantom%20power%20microphone');
  assert.equal(googleScholarUrlFor('Bus', 'mixing console bus'), 'https://scholar.google.com/scholar?safe=active&q=mixing%20console%20bus');
  assert.equal(googleImagesUrlFor('Gain', 'preamp gain knob'), 'https://www.google.com/search?tbm=isch&safe=active&q=preamp%20gain%20knob');
  for (const bad of ['', ' ', 'x', 'https://evil.example', 'a\nb', 'q'.repeat(121), null, 7]) {
    assert.equal(searchPhraseFor('Gain', bad), 'Gain audio', String(bad));
  }
  assert.match(read('src/screens/glossary/GlossaryScreen.tsx'), /searchQuery=\{\(d as \{ search_query\?: string \| null \}\)\.search_query\}/);
  assert.match(read('src/screens/study/FlashcardsScreen.tsx'), /searchQuery=\{card\.search_query\}/);
});
