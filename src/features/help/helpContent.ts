/**
 * Help hub content (Pillar C — docs/design/APE_ONBOARDING_HELP_PLAN_2026_09_07.md §4).
 *
 * The searchable FAQ: short, task-focused answers, each optionally carrying a
 * jump route into the relevant screen ("Open the Tools" — help that takes you
 * there, not a documentation dump). Grouped by the plan's six categories.
 *
 * COPY GOVERNANCE: every answer below is a DRAFT in the owner's voice until
 * ratified — the whole hub ships behind HELP_HUB_ENABLED so nothing here
 * reaches a real user before the owner reads it. Honesty rules apply
 * throughout (uncalibrated meters stay uncalibrated, limits are named, and
 * nothing promises a feature that is not in the app today).
 */

/** Ratified by the owner 2026-09-13 — the hub is live. (Gated the Settings
 *  entry row while the FAQ copy was in draft.) */
export const HELP_HUB_ENABLED = true;

export type HelpCategoryKey =
  | 'start'
  | 'account'
  | 'study'
  | 'tools'
  | 'trouble'
  | 'privacy';

export type HelpJump = {
  /** Button label, e.g. "Open Settings". */
  label: string;
  /** Root-stack route name (cast at the navigate call site). */
  route: string;
  params?: Record<string, unknown>;
};

export type HelpEntry = {
  id: string;
  q: string;
  a: string;
  jump?: HelpJump;
};

/**
 * Owner ruling 2026-12-02 (toddler HOLD H1/H3): "How do I cancel?" sent a
 * signed-in account to the Paywall — a sales page — although the cancel path
 * lives in Settings › MEMBERSHIP › Membership and billing (exit flow, ON
 * 2026-10-24). For an account holder the jump now opens that page. A KNOWN
 * guest has nothing to cancel and keeps today's jump (the entry's own).
 * Same visibility rule as the Settings row: shown unless the tier is known
 * to be a guest, so an account whose read is still loading is never sent to
 * plan cards and prices.
 */
export const CANCEL_ACCOUNT_JUMP: HelpJump = { label: 'Membership and billing', route: 'MembershipBilling' };

export function helpJumpFor(
  entry: HelpEntry,
  who: { knownGuest: boolean; exitFlow: boolean },
): HelpJump | undefined {
  if (entry.id === 'acct-cancel' && who.exitFlow && !who.knownGuest) return CANCEL_ACCOUNT_JUMP;
  return entry.jump;
}

export type HelpCategory = {
  key: HelpCategoryKey;
  title: string;
  entries: HelpEntry[];
};

export const HELP_CATEGORIES: HelpCategory[] = [
  {
    key: 'start',
    title: 'GETTING STARTED',
    entries: [
      {
        id: 'start-account',
        q: 'Do I need an account?',
        a: 'Not to look around — the Professional Audio Glossary is open without one. A free account saves your progress and enrollments; Academy membership unlocks every topic, lab, and tool feature.',
      },
      {
        id: 'start-guest',
        q: 'What is Guest Mode?',
        a: 'Guest Mode lets you use the app without creating an account. Guest data lives only on this device and is cleared when you leave Guest Mode, except lab work: sign in or create an account before you close the app, and the lab work from that visit is saved to it (a members-only lab opened as a preview saves nothing). Create a free account when you want your progress to survive.',
      },
      {
        id: 'start-first-steps',
        q: 'How do I start studying?',
        a: 'Enroll in topics, then open the Study Dashboard. Each topic runs the same loop: work the study methods in order — each one unlocks the next — then take the Topic Quiz to bank the topic.',
      },
      {
        id: 'start-replay',
        q: 'Can I see the welcome screens and hints again?',
        a: 'Yes — use “Replay onboarding hints” at the bottom of this screen (also in Settings). Screen intros and tips show again the next time you open each screen. To watch the intro video again, tap Replay intro on Home.',
      },
    ],
  },
  {
    key: 'account',
    title: 'ACCOUNTS & MEMBERSHIP',
    entries: [
      {
        id: 'acct-includes',
        q: 'What does membership include?',
        a: 'One membership, everything included — every topic, lab, tool feature, and certificate path. What your membership includes stays included; there are no add-ons or surprise fees.',
        jump: { label: 'See membership', route: 'Paywall' },
      },
      {
        // Added 2026-10-22 (compliance review: ROSCA / CA ARL "simple
        // cancellation", Google Play's cancellation-info duty). The manual had
        // no answer to this — the filter note below used to admit the gap.
        id: 'acct-cancel',
        q: 'How do I cancel?',
        a: 'Cancel your Monthly or Annual Academy membership any time in your App Store or Google Play subscription settings, at least 24 hours before it renews. You keep your membership until the end of the time you have paid for. Lifetime is a one-time payment and never renews, so there is nothing to cancel. Your earned certificates stay yours: if you listed them in the Pro Registry, they stay listed, and employers and instructors can still find and verify them after your membership ends. Deleting your Academy account does not cancel a store subscription — cancel it first.',
        jump: { label: 'Manage membership', route: 'Paywall' },
      },
      {
        id: 'acct-code',
        q: 'I have an access or promo code.',
        a: 'Redeem it in Settings under MEMBERSHIP — it works for any signed-in account. Type the code exactly as it was given to you, including the dashes (-).',
        jump: { label: 'Open Settings', route: 'Settings' },
      },
      {
        id: 'acct-device',
        q: 'Can I use my account on two devices?',
        a: 'Your account is active on one device at a time. Signing in on a new device moves your session there — no support ticket needed.',
      },
      {
        id: 'acct-signout',
        q: 'How do I sign out (log out) or switch accounts?',
        a: 'Settings → ACCOUNT → Sign out. You can sign into a different account from the screen that follows.',
        jump: { label: 'Open Settings', route: 'Settings' },
      },
    ],
  },
  {
    key: 'study',
    title: 'STUDYING & CERTIFICATES',
    entries: [
      {
        id: 'study-order',
        q: 'Why are some study methods locked?',
        // Popup review 2 C1 (owner OK 2026-10-27): the list has no unlock order
        // (studyGate.ts rule 2, customListMethodPowered).
        a: 'Methods unlock in order on purpose — each builds on the one before it. Finish the current method and the next opens; the Topic Quiz opens last. My Custom List is the exception: with membership, all of its methods are open from the start. Its quiz only needs 30 terms in the list.',
      },
      {
        // Popup review 2 C1 (owner OK 2026-10-27). Methods = studyGate
        // customListMethods() + customListHasQuiz() (all five since D12,
        // 2026-10-27); nothing is recorded for the list, so it counts toward
        // no certificate.
        id: 'study-custom-list',
        q: 'What is My Custom List?',
        a: 'Your own study deck, built from glossary terms you choose. Tap the three-card icon beside any term in the Glossary, or on a flashcard, to add it. It is always on your Study Dashboard: turn the topic dial to My Custom List. With membership, all of its study methods (flashcards, fill-in-the-blank, matching and scenarios) are open from the start, and once it holds 30 terms you can take a practice quiz of terms picked at random, choosing a length from 30 up to the whole list. It’s practice only and doesn’t count toward a certificate.',
      },
      {
        id: 'study-quiz',
        q: 'What does passing a Topic Quiz do?',
        a: 'It banks that topic in My Progress and counts it toward every certificate that requires it.',
      },
      {
        id: 'study-labs',
        q: 'Do labs count toward certificates?',
        a: 'Yes — certificates can require hands-on labs alongside their topics. A certificate’s own page lists exactly what it needs.',
      },
      {
        id: 'study-certs',
        q: 'Where are my certificates?',
        a: 'My Progress → CERTIFICATES. An earned certificate can be downloaded and carries a verification QR code, so anyone you show it to can confirm it is real.',
      },
      {
        id: 'study-resume',
        q: 'Will the app remember where I left off?',
        a: 'Yes — studying resumes from where you stopped, per topic and per method, on any signed-in account.',
      },
      {
        id: 'enroll-loaded',
        q: 'What does LOADED / UNLOADED mean on my enrollments?',
        a: 'LOADED puts that topic on your Study Dashboard; UNLOADED takes it off the Study Dashboard while keeping the enrollment and all of its progress. Required core topics stay loaded until you complete them.',
      },
      {
        id: 'enroll-add-remove',
        q: 'How do I add or remove enrollments?',
        a: 'BROWSE & ADD on the Enrollments page enrolls you in certificates, programs, subjects, fields, or single topics. Removing uses each topic card’s hold-to-remove control — unloading a topic from the deck does NOT unenroll it.',
      },
      {
        id: 'enroll-reorder',
        q: 'Can I reorder my enrolled topics?',
        // ⌂ On Home dropped from this list 2026-09-19 with the rest of the
        // Home setup — see HOME_SETUP_HIDDEN_FOR_LAUNCH in EnrollmentScreen.
        // Naming a chip that is not on screen sends the reader hunting.
        a: 'Yes — press and hold a topic card until it pops up, then drag it up or down and let go to drop it. Reordering works while no filter chip (A–Z, Not started) is active.',
      },
      {
        id: 'enroll-progress',
        q: 'What do the progress meters on my enrollments show?',
        // CORRECTED 2026-09-18. Both sentences described an earlier design, and
        // together they told a learner the opposite of what they will see.
        //
        // "averages the topics it requires" is false: every award figure is
        // completeCount / totalCount over WHOLE topics (awards/api.ts:132,
        // AwardProgressScreen.tsx:169, CredentialWall.tsx:232) — a step
        // function, not a mean. And "100% marks the topic complete" is false
        // too: the topic meter is the mean of the four STUDY METHODS, while
        // `status` becomes 'complete' server-side when the quiz is passed (the
        // status enum even carries a distinct 'passed_incomplete').
        //
        // So a learner 90% through all five topics of a certificate was told the
        // award meter averages them, opened Award Progress, saw 0% and 0 of 5 —
        // and the Help they checked to make sense of it confirmed the wrong
        // model. That is the one number showing how close they are to the
        // credential they are paying for.
        a: 'Each enrolled topic’s meter is your study progress in that topic — the average of its four study methods. An award’s meter is different: it counts the required topics you have finished OUTRIGHT, so it moves a whole topic at a time. A topic counts once its quiz is passed, not when its study meters reach 100%.',
      },
      /**
       * ⛔ 'enroll-home' PULLED FOR LAUNCH 2026-09-19, with the controls it
       * described — see HOME_SETUP_HIDDEN_FOR_LAUNCH in EnrollmentScreen.
       * A searchable answer explaining a button nobody can find is worse
       * than no answer: it reads as a feature the reader has failed to
       * locate. Restore it in the same change that restores the button.
       *
       *   id: 'enroll-home'
       *   q:  'What is HOME SETUP and the ⌂ house mark?'
       *   a:  'HOME SETUP chooses which of your enrolled topics appear as
       *        cards on the Home screen (the Glossary and Audio Tools are
       *        always there). A ⌂ mark on a topic card means that topic is
       *        on Home.'
       */
    ],
  },
  {
    key: 'tools',
    title: 'TOOLS & LABS',
    entries: [
      {
        id: 'tools-calibration',
        q: 'Are the meters calibrated?',
        a: 'Not out of the box. Phone microphones are uncalibrated; the SPL meter lets you set a calibration offset against a trusted meter, which brings readings closer, but still read them as approximate, for training. For absolute measurements use a calibrated SPL meter or measurement mic.',
      },
      {
        id: 'tools-mic',
        q: 'Why does the app want the microphone?',
        a: 'The measurement tools listen to the room to show live level and frequency content. Audio is analyzed on your phone as it happens — it is not uploaded.',
      },
      {
        id: 'tools-no-mic',
        q: 'Can I use the app without giving mic access?',
        a: 'Yes. Everything except live measurement works without the mic: all study features, calculators, references, and the tool demos. The live meters simply can’t hear the room.',
      },
      {
        id: 'tools-saved',
        q: 'Where do saved measurements go?',
        a: 'The Measurement Library, stored on this device — not in the cloud. Saving is part of Academy membership.',
        jump: { label: 'Open the Tools', route: 'ToolsHub' },
      },
      {
        id: 'tools-limits',
        q: 'Why did a calculator or the glossary stop and ask me to wait?',
        a: 'Free use has weekly limits, with or without an account — 5 calculations and 14 glossary definitions a week; each count resets one week after your first use. Academy membership removes both caps.',
      },
    ],
  },
  {
    key: 'trouble',
    title: 'TROUBLESHOOTING',
    entries: [
      {
        id: 'tr-lowsignal',
        q: 'A tool says LOW SIGNAL or shows no reading.',
        a: 'The mic isn’t hearing enough. Move closer to the source, raise the level, and check nothing is covering the microphone. Very quiet rooms sit near a phone mic’s noise floor — that limit is real, not a bug.',
      },
      {
        id: 'tr-bluetooth',
        q: 'Sound through Bluetooth behaves oddly.',
        a: 'Bluetooth adds delay and its own processing, and the tools will warn when they detect it. For labs and ear training, wired headphones or the phone speaker give the honest signal.',
      },
      {
        id: 'tr-stuck',
        q: 'A screen is stuck or something looks wrong.',
        a: 'Fully close the app and reopen it — that fixes most one-off glitches. If it keeps happening, report it from this screen; the report carries the details we need to find it.',
      },
      {
        id: 'tr-progress',
        q: 'My progress didn’t save.',
        a: 'Check you are signed in (Guest Mode progress stays on the phone only). Work done offline syncs the next time the app is online.',
      },
    ],
  },
  {
    key: 'privacy',
    title: 'PRIVACY & DATA',
    entries: [
      {
        id: 'pv-leaves',
        q: 'What does the app send off my phone?',
        // COMPLETED 2026-09-17: this listed the sync and omitted the two things
        // a person asking this question most wants named — crash reporting and
        // usage analytics, both of which are ON. Answering "what does the app
        // send off my phone?" with a partial list is worse than not answering.
        a: 'Your account’s study progress and enrollments sync so they survive a new phone. The app also sends crash reports and anonymous usage counts (which screens are opened, whether a quiz was passed) so we can find faults and see what is used — never your answers, your notes, your measurements or anything that identifies you. Audio from the tools is never uploaded, and saved measurements stay on this device.',
      },
      {
        id: 'pv-calibration',
        q: 'What is “contribute anonymized calibration data”?',
        a: 'Optional, off until you turn it on: after you calibrate, it shares only your calibration offset and phone model — never audio, location, or anything identifying — so owners of the same phone start closer to accurate.',
      },
      {
        id: 'pv-registry',
        q: 'Is my profile public?',
        a: 'No. The Pro Registry is a separate, opt-in public listing for adults who choose it — nothing about you is published unless you explicitly publish it, and you can remove your listing.',
      },
      {
        id: 'pv-delete',
        q: 'How do I delete my account?',
        // CORRECTED 2026-09-17. This told people to email support, which is both
        // wrong — the app has had a working in-app Delete Account control for
        // months — and the exact pattern App Review guideline 5.1.1(v) exists to
        // stop: an account that can be created in the app must be deletable in
        // the app, without contacting anyone.
        a: 'Settings → ACCOUNT AND PRIVACY → Delete account and personal data. Enter your password and tap Delete my account to confirm. It permanently erases your personal data and signs you out. You do not need to contact us.',
      },
    ],
  },
];

/**
 * Words that carry no signal in a help query. Dropping them is what lets a
 * whole question work as a filter instead of dead-ending.
 */
const STOP_WORDS = new Set([
  'a', 'an', 'the', 'is', 'are', 'was', 'were', 'be', 'been', 'do', 'does',
  'did', 'how', 'what', 'when', 'where', 'why', 'who', 'which', 'can', 'could',
  'should', 'would', 'will', 'i', 'my', 'me', 'we', 'our', 'you', 'your',
  'to', 'of', 'in', 'on', 'for', 'with', 'at', 'from', 'by', 'about', 'and',
  'or', 'it', 'this', 'that', 'get', 'got', 'if', 'so', 'as', 'not',
]);

/**
 * Filter the manual by keyword.
 *
 * ── WHY THIS IS TOKENISED AND NOT A SUBSTRING MATCH (owner 2026-09-19) ──────
 *
 * Owner: "the help search implies we have a smart search and we dont, so we
 * need to limit or not have the field… it just returns that it cant find
 * anything anyway (remove this frustration)."
 *
 * The old version lowercased the WHOLE query and asked whether the text
 * `includes()` it. So "how do I cancel" looked for that literal string and
 * found nothing, in a manual that answers exactly that question. Every
 * natural sentence dead-ended, which is precisely the frustration.
 *
 * Now the query is split into words, the ones that carry no meaning are
 * dropped, and an entry matches when it contains ALL the remaining words
 * anywhere in its title, question or answer. "how do I log out" reduces to
 * ["log", "out"] and lands. AND rather than OR, because two words should
 * narrow.
 *
 * ⚠️ This does NOT fix a content gap, and it must not be mistaken for one.
 * A filter can only reach answers that were written; missing topics are a
 * writing job, not a search job. (The example here used to be "how do I
 * cancel", which found nothing because nobody had written it — the
 * 'acct-cancel' entry was written on 2026-10-22, and now it lands.)
 *
 * It is still a keyword FILTER, not a search engine — no stemming, no
 * synonyms, no ranking. The UI now says "filter" and stops promising
 * otherwise, which was the other half of the complaint.
 *
 * A query that is ALL stop words ("how do I") reduces to nothing, and the
 * honest answer to nothing is everything — return the whole manual rather
 * than an empty screen.
 *
 * Category TITLE matching keeps the whole category — without it, the
 * ToolsHub "?" pre-fill "tool" missed two of the five TOOLS & LABS entries
 * whose ratified answers never use the word (2026-09-13 audit; the copy is
 * governed, the filter logic is not).
 */
export function filterHelp(query: string): HelpCategory[] {
  const words = query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w));
  if (words.length === 0) return HELP_CATEGORIES;

  const hasAll = (text: string) => words.every((w) => text.includes(w));

  return HELP_CATEGORIES.map((c) => {
    if (hasAll(c.title.toLowerCase())) return c;
    return {
      ...c,
      entries: c.entries.filter((e) => hasAll(`${e.q} ${e.a}`.toLowerCase())),
    };
  }).filter((c) => c.entries.length > 0);
}
