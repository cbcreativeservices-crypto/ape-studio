/**
 * Rulings fix round, area "profile" (owner rulings 2026-12-02, LEAD calls
 * under "decide what's best for learning, understanding and cognition").
 *
 *  R1  NEXT UP (CredentialWall) and the award progress page drop "N of 12",
 *      "3/12" and "25%" totals (D117); the ring / bar stay as a picture only.
 *  R2  Career Finder: a KNOWN guest is never told "Saved" / "★ SAVED"; their
 *      stars and feedback are "kept until you close the app" (D57).
 *  R3  Career Finder results step 1 switches for non-members like the family
 *      screen (adding a topic is members-only).
 *  R4  CredentialDetailModal: an "unknown" enrolled state while the bundle
 *      store is loading / unreadable — never ENROLL for an enrolled credential.
 *  R5  The unused amIAdmin() wrapper is removed.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');

describe('R1 progress says what was DONE, never N of total', () => {
  it('CredentialWall NEXT UP: no "N of total", no "3/12" ring label', () => {
    const s = read('src/screens/achievements/CredentialWall.tsx');
    assert.doesNotMatch(s, /completeCount\} of \$\{result\.totalCount\}/);
    assert.doesNotMatch(s, /centerLabel=\{`\$\{result\.completeCount\}\/\$\{result\.totalCount\}`\}/);
    assert.match(s, /<ProgressRing size=\{48\} progress=\{progress\} color=\{accent\} \/>/);
    assert.match(s, /\{topicsDoneHint\(result\.completeCount, result\.totalCount\)\}/);
    assert.match(s, /Next up: \$\{result\.name\}, \$\{topicsDoneHint\(result\.completeCount, result\.totalCount\)\}\. Opens its progress\./);
    assert.match(s, /import \{ topicsDoneHint \} from '\.\.\/\.\.\/features\/profile\/progressWords';/);
  });

  it('AwardProgressScreen: no "/ total", no percent text; bar is a picture only', () => {
    const s = read('src/screens/awards/AwardProgressScreen.tsx');
    assert.doesNotMatch(s, /> \/ \{totalCount\}/);
    assert.doesNotMatch(s, /\{pct\}%<\/Text>/);
    assert.doesNotMatch(s, /progressPct/);
    assert.match(s, /<Text style=\{styles\.progressOf\}> done<\/Text>/);
    assert.match(s, /<Text style=\{styles\.progressOf\}>Not started yet<\/Text>/);
    assert.match(s, /<View style=\{styles\.track\} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">/);
  });
});

describe('R2 Career Finder: a known guest is never told "saved"', () => {
  const res = read('src/screens/careerfinder/CareerFinderResultsScreen.tsx');
  const hub = read('src/screens/careerfinder/CareerFinderScreen.tsx');
  const fam = read('src/screens/careerfinder/CareerFamilyScreen.tsx');
  const kit = read('src/screens/careerfinder/kit.tsx');

  it('results: guest wording from useGuestWording, STARRED/STAR, never SAVED', () => {
    assert.match(res, /const guest = useGuestWording\(\)\.guest;/);
    assert.match(res, /saved \? \(saving \? \(guest \? '★ STARRED' : '★ SAVED'\) : '★ NOT SAVED'\) : guest \? '☆ STAR' : '☆ SAVE'/);
    assert.match(res, /guest \? \(saved \? `Remove the star from \$\{f\.name\}` : `Star \$\{f\.name\}\. Kept until you close the app\.`\)/);
    assert.match(res, /: guest \? 'Kept until you close the app\. To send it to the Academy, use the button\./);
    assert.match(res, /confirmReset\([^\n]*, guest \? GUEST_RESET_MESSAGE : undefined\)/);
  });

  it('hub + family page + reset question', () => {
    assert.match(hub, /export const GUEST_RESET_MESSAGE = 'Clears your answers and results\. Starred families are kept until you close the app\.';/);
    assert.match(hub, /saving \? \(guest \? 'STARRED FAMILIES — KEPT UNTIL YOU CLOSE THE APP' : 'SAVED FAMILIES'\)/);
    assert.match(hub, /confirmReset\(\(\) => resetCareerFinder\(\), guest \? GUEST_RESET_MESSAGE : undefined\)/);
    // Checker 2026-12-02: the START hint (read aloud) is not "saved" for a guest either.
    assert.match(hub, /hint=\{saving \? \(guest \? `Begins the \$\{QUESTION_COUNT\} questions\. Your answers are kept until you close the app\.` : /);
    assert.match(fam, /const guest = useGuestWording\(\)\.guest;/);
    assert.ok(fam.indexOf('const guest = useGuestWording().guest;') < fam.indexOf('if (!fam) {'), 'hook above the early return');
    assert.match(fam, /<SaveStar saved=\{saved\} onPress=\{\(\) => toggleSavedFamily\(fam\.id\)\} name=\{fam\.name\} guest=\{guest\} \/>/);
    assert.match(fam, /\{saved && saving && guest \? <Text[^>]*>STARRED — KEPT UNTIL YOU CLOSE THE APP<\/Text> : null\}/);
    assert.match(kit, /guest\s*\? \(saved \? `Remove the star from \$\{name\}` : `Star \$\{name\}\. Kept until you close the app\.`\)/);
  });
});

describe('R3 Career Finder step 1 matches the family screen for non-members', () => {
  it('upsell → "see which Academy topics lead into it"; members keep "add its first topic"', () => {
    const res = read('src/screens/careerfinder/CareerFinderResultsScreen.tsx');
    assert.match(res, /const upsell = useUpsellAllowed\(\);/);
    assert.match(res, /\{upsell \? \(\s*<>Open <Text style=\{styles\.em\}>\{result\.top\[0\]\.family\.name\}<\/Text> and see which Academy topics lead into it\.<\/>\s*\) : \(\s*<>Open <Text style=\{styles\.em\}>\{result\.top\[0\]\.family\.name\}<\/Text> and add its first topic to your study list\.<\/>/);
  });
});

describe('R4 CredentialDetailModal: enrolled state is unknown until the bundles are read', () => {
  const s = read('src/screens/awards/CredentialDetailModal.tsx');
  it('reads the bundle store face and never claims ENROLL / ENROLLED before it is read', () => {
    assert.match(s, /import \{ useBundlesReadState \} from '\.\.\/\.\.\/features\/enrollment\/enrolledBundlesStore';/);
    assert.match(s, /const bundlesRead = useBundlesReadState\(\);\s*const enrollKnown = bundlesRead === 'read';/);
    assert.match(s, /const enrolled = enrollKnown && !!credential && !!isEnrolled\?\.\(credential\);/);
    assert.match(s, /const enrollLabel = !enrollKnown\s*\? bundlesRead === 'loading'\s*\? 'CHECKING YOUR ENROLLMENTS…'\s*: 'COULDN’T CHECK YOUR ENROLLMENTS'/);
  });
  it('the button does nothing until known, and the unreadable face explains', () => {
    assert.match(s, /if \(!enrollKnown\) return; \/\/ not known yet: nothing to toggle\s*const now = Date\.now\(\);/);
    assert.match(s, /disabled=\{!enrollKnown\}/);
    assert.match(s, /bundlesRead === 'unreadable' \? \(\s*<Text style=\{styles\.enrollUnknownNote\}>\s*Your enrollments couldn’t be read on this device just now\. Nothing has been removed\./);
    // STUDY NOW / GO TO MY ENROLLMENTS still key on the (now honest) enrolled flag.
    assert.match(s, /\{enrolled && onStudy \? \(/);
  });
});

describe('R5 amIAdmin() wrapper removed', () => {
  it('no amIAdmin( definition or caller remains; amIAdminRead stays', () => {
    const api = read('src/features/employer/api.ts');
    assert.doesNotMatch(api, /export async function amIAdmin\(/);
    assert.match(api, /export async function amIAdminRead\(\): Promise<boolean \| null>/);
    assert.match(read('src/screens/profile/AdminSection.tsx'), /amIAdminRead\(\)/);
  });
});
