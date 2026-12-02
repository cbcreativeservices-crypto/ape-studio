/**
 * TODDLER PASS 2 — area #10 profile (2026-12-02).
 *
 * C1 (P1 correction). Profile's QR tile: a re-read (focus, RETRY) cleared the
 *    error but left `profileAnswered` true, so after a failed read the tile said
 *    "Issued when your Registry ID goes live" (a no-ID claim) for the whole
 *    retry. A re-read is unanswered again until it lands.
 * S1. Share sheets in this area open through lib/shareSheet (shareText /
 *    openSystemSheet), so a sheet the app opened does not trip the
 *    leave-the-app mute on Android.
 * B1. Profile ADMIN rows: a clean is_admin answer is kept only for the account
 *    it was asked for; another account on a still-mounted Profile re-asks.
 * N1. SHARE QR photographed the card with the holder name read once at mount:
 *    a name changed further down Profile went out under the OLD name. The name
 *    is read again (strictly) right before the capture.
 * N2. YOUR PUBLIC PAGE: a failed token read answers null like "no page", and
 *    the row (on the mounted Profile tab) never asked again. It re-asks on each
 *    return to Profile while there is no link.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const stripComments = (src: string) =>
  src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');

test('C1 · a profile re-read is unanswered again (no "not issued" QR during a retry)', () => {
  const s = stripComments(read('src/screens/profile/ProfileScreen.tsx'));
  const fn = s.slice(s.indexOf('const loadProfile = useCallback'), s.indexOf('fetchProfile()', s.indexOf('const loadProfile = useCallback')));
  assert.match(fn, /setProfileError\(false\);\s*if \(profileFailed\.current\) setProfileAnswered\(false\);/);
  // checker P2: only after a FAILED read, so a clean profile does not flash "Loading" on every focus
  assert.match(s, /profileFailed\.current = res\.state === 'unavailable';/);
  assert.match(s, /if \(current\(\)\) profileFailed\.current = true;/);
});

test('S1 · the five share sites in this area use lib/shareSheet, no raw sheet calls', () => {
  const sites: [string, RegExp][] = [
    ['src/features/credentials/shareCredential.ts', /await shareText\(\{ message, url \}\)/],
    ['src/features/credentials/certificatePdf.ts', /await openSystemSheet\(\(\) =>\s*share\.shareAsync\(uri\.startsWith/],
    ['src/screens/instructor/InstructorStudentsScreen.tsx', /await shareText\(\{\s*message: `My Pro Audio Training Academy instructor code/],
    ['src/screens/profile/InstructorCodeRow.tsx', /await shareText\(\{\s*message: `My Pro Audio Training Academy instructor code/],
    ['src/screens/profile/PublicPageRow.tsx', /await shareText\(\{\s*message:/],
  ];
  for (const [file, re] of sites) {
    const s = stripComments(read(file));
    assert.match(s, re, file);
    assert.doesNotMatch(s, /Share\.share\(/, file);
    assert.match(s, /from '\.\.\/\.\.\/lib\/shareSheet'/, file);
  }
  // The PDF's only shareAsync is the one inside openSystemSheet.
  const pdf = stripComments(read('src/features/credentials/certificatePdf.ts'));
  assert.equal(pdf.match(/\.shareAsync\(/g)?.length, 1);
  assert.equal(pdf.match(/openSystemSheet\(\(\) =>\s*share\.shareAsync\(/g)?.length, 1);
});

test('B1 · ADMIN rows: a clean answer is keyed on the account it was asked for', () => {
  const s = stripComments(read('src/screens/profile/AdminSection.tsx'));
  assert.match(s, /safeSessionResult\(supabase\.auth\.getSession\(\), 'adminSection'\)/);
  assert.match(s, /return timedOut \? undefined : result\.data\.session\?\.user\?\.id \?\? null;/);
  // the ask names the account before asking is_admin, and records it on a clean answer
  assert.match(s, /const uid = await sessionUid\(\);\s*const v = await amIAdminRead\(\);/);
  assert.match(s, /if \(uid === undefined\) failed\.current = true;\s*else if \(v !== null\) askedFor\.current = uid;/);
  // focus after a clean answer: another account hides the rows and asks again; a stall is no change
  assert.match(
    s,
    /if \(mine !== ticket\.current \|\| uid === undefined \|\| uid === askedFor\.current\) return;\s*setIsAdmin\(false\);\s*ask\(\);/,
  );
});

test('N1 · SHARE QR reads the holder name again before photographing the card', () => {
  const s = stripComments(read('src/features/credentials/CredentialShareRow.tsx'));
  const fn = s.slice(s.indexOf('const qrNow = useCallback'), s.indexOf('const imageNow = useCallback'));
  const fresh = fn.indexOf('fresh = await fetchMyRegistryName()');
  const capture = fn.indexOf('captureAndShare(');
  assert.ok(fresh > 0 && capture > fresh, 'the name is read before the capture');
  // a failed read never photographs a guessed name
  assert.match(fn, /catch \{\s*setBusy\(null\);\s*setLoadNonce\(\(n\) => n \+ 1\);\s*say\(shareOutcomeMessage\(\{ ok: false, reason: 'failed' \}, 'QR'\)\);\s*return;/);
  // a changed name is set and painted before the capture
  assert.match(fn, /if \(nameNow !== holderName\) \{\s*setHolderName\(nameNow\);\s*await new Promise\(\(done\) => \{\s*settle\.current = setTimeout\(done, NAME_REPAINT_MS\);\s*\}\);/);
  assert.match(fn, /\[token, tokenFailed, nameFailed, holderName, url, say\]/);
  // a row closed during the read starts no beat (checker P2)
  assert.match(fn, /if \(!mounted\.current\) return;\s*const nameNow = fresh/);
  // the beat is cleared on unmount (pattern P10)
  assert.match(s, /mounted\.current = false;\s*if \(settle\.current\) clearTimeout\(settle\.current\);/);
});

test('N2 · YOUR PUBLIC PAGE asks again on focus while there is no link', () => {
  const s = stripComments(read('src/screens/profile/PublicPageRow.tsx'));
  assert.match(s, /import \{ useFocusEffect \} from '@react-navigation\/native';/);
  assert.match(s, /useFocusEffect\(\s*useCallback\(\(\) => \{\s*if \(seen\.current && !urlRef\.current\) void load\(\);\s*seen\.current = true;/);
  assert.match(s, /urlRef\.current = url;/);
});
