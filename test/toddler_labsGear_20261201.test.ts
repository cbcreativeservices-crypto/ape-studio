/**
 * Toddler pass 1 — labsGear (area #6), 2026-12-01. Each block pins one fix.
 * Source-reading tests normalise line endings (Windows checkouts are CRLF).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const src = (p: string) => readFileSync(join(process.cwd(), p), 'utf8').replace(/\r\n/g, '\n');

test('Mixing Guides hub: a touch that stops a fling opens no guide (G1)', () => {
  const s = src('src/screens/lab/mixingGuides/MixingGuidesHubScreen.tsx');
  // the list knows when it is gliding
  assert.match(s, /onMomentumScrollBegin=\{onFlingStart\}/);
  assert.match(s, /onMomentumScrollEnd=\{onFlingEnd\}/);
  // a touch that lands while it glides records no card, so the tap detector opens nothing
  assert.match(s, /const stopsFling = flinging\.current;/);
  assert.match(s, /id: hit && !stopsFling \? hit\.id : null/);
  // and the flag never outlives the touch that stopped the glide
  const end = s.slice(s.indexOf('const onFingerEnd'), s.indexOf('const onFingerUp'));
  assert.match(end, /flinging\.current = false;/);
  // nor a new drag (iOS sends no momentum end when a finger stops the glide and drags on)
  const drag = s.slice(s.indexOf('const onDragStart'), s.indexOf('const onFlingStart'));
  assert.match(drag, /flinging\.current = false;/);
});

test('Foundations Course and Playground link to each other by going BACK, never pushing a copy (G2)', () => {
  const course = src('src/screens/lab/foundations/FoundationsCourseScreen.tsx');
  const play = src('src/screens/lab/foundations/FoundationsPlaygroundScreen.tsx');
  // React Navigation 7 pushes a duplicate unless `pop: true` is given
  assert.match(course, /navigation\.navigate\('FoundationsPlayground', undefined, \{ pop: true \}\)/);
  assert.doesNotMatch(course, /navigation\.navigate\('FoundationsPlayground'\)/);
  assert.match(play, /\.navigate\('FoundationsCourse', undefined, \{ pop: true \}\)/);
  assert.doesNotMatch(play, /navigate\('FoundationsCourse' as never\)/);
});

test('Production stage → packet goes BACK to a packet already under it (G3)', () => {
  const s = src('src/screens/lab/production/ProductionStageScreen.tsx');
  assert.match(s, /navigation\.navigate\('ProductionPacket', \{ lab, projectId: project\.id \}, \{ pop: true \}\)/);
  // the packet re-reads on focus, so a packet gone back to shows the stage's answers
  const p = src('src/screens/lab/production/ProductionPacketScreen.tsx');
  assert.match(p, /useFocusEffect\(\s*useCallback\(\(\) => \{\s*void load\(\);/);
});

test('Miking lesson host is keyed by the lesson, so a changed id never keeps the last lesson state (G4)', () => {
  const s = src('src/screens/lab/miking/MikingLessonScreen.tsx');
  assert.match(s, /<LessonHost key=\{lesson\.id\} lesson=\{lesson\} art=\{art\} startPage=\{params\.page\} \/>/);
});

test('A failed read re-renders the Stage Plot library and the Miking observations onto their UNREADABLE face (G5)', () => {
  const sp = src('src/features/stageplot/spStore.ts');
  const fn = sp.slice(sp.indexOf('export function useSpLibraryFace'));
  assert.match(fn, /store\.useReadState\(\)/);
  assert.doesNotMatch(fn.slice(0, fn.indexOf('\n}')), /store\.useHydrated\(\)/);
  const ob = src('src/screens/lab/miking/engine/progress/observations.ts');
  assert.match(ob, /return store\.useReadState\(\) === 'unreadable';/);
});
