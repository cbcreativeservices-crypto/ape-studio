/**
 * TODDLER PASS 1 — area #10 profile (2026-12-01 night).
 *
 * 1. fetchMyCredentials ignored the certificate / program NAME reads' errors:
 *    every held credential became "Certificate" / "Program" (no slug) — listed,
 *    printed on the PDF and shared that way. A failed name read now throws.
 * 2. Profile's publish manifest said "0 certificates you have earned" while the
 *    credentials read was still out (loading is not "none").
 * 3. Profile hid the CREDENTIALS section on a failed read — identical to
 *    "none earned" for a member who holds credentials. It now says it failed.
 * 4. The ID card's QR tile said "Issued when your Registry ID goes live"
 *    while the ID was loading, after a failed read, and when my_identity()
 *    failed inside an otherwise good profile read (that error was ignored).
 * 5. YOUR STUDENTS: the quiet re-read on focus replaced a loaded class with
 *    "couldn't load" when it failed.
 * 6. The Profile ADMIN rows asked is_admin() once at mount: an admin who opened
 *    the app offline lost them until a restart. A failed read re-asks on focus.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const stripComments = (src: string) =>
  src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');

test('1 · a failed credential NAME read throws, never "Certificate" as the name', () => {
  const s = stripComments(read('src/features/credentials/api.ts'));
  const at = s.indexOf('const [certRes, progRes]');
  const meta = s.indexOf('const meta');
  assert.ok(at > 0 && meta > at);
  assert.match(s.slice(at, meta), /if \(certRes\.error \|\| progRes\.error\) throw /);
});

test('2 · the manifest does not count credentials before the read answers', () => {
  const s = read('src/screens/profile/ProfileScreen.tsx');
  assert.match(s, /const \[credsRead, setCredsRead\] = useState\(false\);/);
  assert.match(s, /setCredsFailed\(false\);\s*setCredsRead\(true\);/);
  const man = s.slice(s.indexOf('ON MY PUBLIC PAGE'));
  assert.match(man.slice(0, 900), /: !credsRead\s*\?\s*'· The certificates you have earned'\s*:\s*`· \$\{credentials\.length\}/);
});

test('3 · a failed credentials read is SAID in CREDENTIALS, not hidden as "none"', () => {
  const s = read('src/screens/profile/ProfileScreen.tsx');
  assert.match(s, /\{credsFailed && credentials\.length === 0 \? \(\s*<Section title="CREDENTIALS"/);
  assert.match(s, /Couldn’t load your credentials just now\./);
});

test('4 · the ID QR tile never says "not issued" while loading or after a failed read', () => {
  const s = read('src/screens/profile/ProfileScreen.tsx');
  assert.match(s, /const \[profileAnswered, setProfileAnswered\] = useState\(false\);/);
  assert.match(s, /const idQrPending = profileError \|\| profile\?\.identityFailed\s*\?\s*'Couldn’t load your QR'\s*:\s*!profileAnswered\s*\?\s*'Loading your ID…'\s*:\s*undefined;/);
  const qrs = s.match(/<CredentialQr token=\{profile\?\.qrToken\}[^>]*\/>/g) ?? [];
  assert.equal(qrs.length, 2);
  for (const q of qrs) assert.match(q, /pendingLabel=\{idQrPending\}/);
  // The RETRY row also shows for a failed identity read.
  assert.match(s, /\{profileError \|\| profile\?\.identityFailed \? \(\s*<Pressable/);
  const api = stripComments(read('src/features/profile/api.ts'));
  assert.match(api, /identityFailed = !!identityRes\.error && identityRes\.error\.code !== 'PGRST116';/);
  assert.match(api, /qrToken: ident\?\.qr_token \?\? null,\s*identityFailed,/);
});

test('5 · YOUR STUDENTS: a failed quiet re-read keeps the class on screen', () => {
  const s = stripComments(read('src/screens/instructor/InstructorStudentsScreen.tsx'));
  assert.match(
    s,
    /if \(quiet && got\.state === 'error'\) \{\s*setRead\(\(cur\) => \(typeof cur === 'object' && cur\.state === 'ready' \? cur : got\)\);\s*return;\s*\}/,
  );
});

test('6 · ADMIN rows: a failed is_admin read re-asks on focus', () => {
  const api = stripComments(read('src/features/employer/api.ts'));
  const fn = api.slice(api.indexOf('export async function amIAdminRead'));
  assert.match(fn.slice(0, 400), /if \(error\) return null;/);
  assert.match(fn.slice(0, 400), /catch \{\s*return null;/);
  const s = stripComments(read('src/screens/profile/AdminSection.tsx'));
  assert.match(s, /amIAdminRead\(\)/);
  assert.match(s, /useFocusEffect\(\s*useCallback\(\(\) => \{\s*if \(failed\.current\) ask\(\);/);
  assert.match(s, /failed\.current = v === null;/);
});
