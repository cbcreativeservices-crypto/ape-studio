# AP&E — engineering lessons and pain points

**Durable, cumulative.** Add to it; do not rewrite it. Every entry here cost
real time, a real rejection, or a real user-visible break. The point is that
the NEXT session does not pay for it again.

Started 2026-09-19 from a session that hit the same class of error four times.

---

## 1 · ⛔ THE BIGGEST ONE: what the platform CHECKS ≠ what your code CALLS

Four separate breaks in one day, all from the same reasoning error: *"the app
never uses this, so the declaration is unnecessary."*

| What I removed | What happened |
|---|---|
| `photosPermission: false` on expo-media-library | **Apple rejected the upload, error 90683.** The SDK LINKS PhotoKit read APIs regardless of the flag, and Apple's scanner reads the BINARY, not the code paths. |
| Android `blockedPermissions` for the same feature | **Save-to-Photos broke on device.** `requestPermissionsAsync(writeOnly:true)` maps to `WRITE_EXTERNAL_STORAGE`/`READ_MEDIA_IMAGES`, and Android returns DENIED instantly for anything the manifest omits. No prompt, no error — the save just does not happen. |
| — | I had ALREADY written the Apple lesson down and flagged Android as "the identical mechanism, untested". It failed within the hour. Writing a warning is not the same as acting on it. |

**The rule:** a permission or purpose string must describe what the BINARY CAN
DO, not what the app chooses to do. "We never call it" is not a defence to a
linker-level scan or a manifest lookup. Trimming is only safe when the SDK
providing the capability is also removed.

**Corollary:** if you catch yourself writing "this is probably fine, the same
issue might apply elsewhere" — go and check the elsewhere, now.

---

## 2 · ⛔ Postgres grants: three traps, all silent

**(a) `service_role` has SELECT on 5 of 129 public tables.** Grants in this
project are added per feature. An Edge Function doing `admin.from('table')`
fails with a bare error and **does not reach anything after it** — while the
user has already been told "submitted". Use a SECURITY DEFINER RPC granted to
`service_role`; `employer_application_for_finalize` is the worked example, and
it also folds the ownership check into SQL so the caller cannot get it wrong.

**(b) `service_role` does NOT inherit from `postgres`.** A function owned by
postgres with ACL `{postgres=X/postgres}` is unreachable to it. Verify with
`pg_has_role('service_role','postgres','USAGE')` → false.

**(c) PUBLIC inheritance makes a revoke look done when it is not.**
`revoke execute … from anon` is a **no-op** while PUBLIC holds EXECUTE. Always
`revoke … from public, anon, authenticated` and then re-read
`has_function_privilege`. I reported a revoke as complete once when it had
changed nothing.

**Always verify a grant change by reading it back**, never by assuming the
statement did what it said.

---

## 3 · ⛔ EAS fingerprints and OTA

- **Fingerprints are PER-PLATFORM.** A bare `fingerprint:generate` returns a
  platform-agnostic hash that matches NEITHER build and will convince you OTA
  is broken when it is not. Always `--platform ios` / `--platform android` when
  comparing against `eas build:list`.
- **`eas.json` is a fingerprint input** (`reasons: ['easBuild']`), including its
  `submit` block. Editing it moves the runtimeVersion and closes OTA to every
  installed build. Prefer interactive `eas submit` over writing submit config.
  - **MEASURED 2026-09-24.** Adding `ios.buildArtifactPaths` to the `production`
    profile — four lines, nested under `ios`, touching nothing native:

    | platform | before | after |
    |---|---|---|
    | ios | `e65788533c…` | `64a7eddf33…` |
    | android | `78622e4e4f…` | `02255b7bae…` |

    **Android moved too**, although the edit is scoped under `ios`: fingerprint
    hashes the whole `eas.json` FILE, not the resolved profile. There is no such
    thing as a platform-scoped eas.json edit. Treat ANY eas.json change as
    "no OTA reaches anyone until the next build ships on both platforms."
- **`.easignore` is fingerprint source #1** and is hashed AS IT SITS ON DISK,
  so CRLF vs LF breaks OTA with no edit at all. Pinned via
  `.easignore text eol=lf`. Do NOT pin `.gitignore` — its CRLF on disk is what
  the installed builds were keyed to, because **EAS uploads the working copy**.
- **Any native dep changes the runtimeVersion**, so native adds and the build
  are ONE commit. Publishing OTA after a native add succeeds and delivers
  nothing, silently.
- **The EAS upload is 80% `.git`.** 572 MB archive, of which 668 MB raw is
  `.git` (three website demo videos in history: home.mp4 65 MB, tools.mov
  43 MB, lab.mp4 24 MB). One line in `.easignore` fixes it — and must ride with
  a native build. Parked in APE_NEXT_BUILD_CHECKLIST.md.

---

## 4 · ⛔ React Native accessibility: three non-obvious rules

- **`accessible` on a `<View>` is not a free win.** RN `<Text>` is accessible
  BY DEFAULT, so a summary row with Text children reads the sentence on iOS and
  stutters every fragment on Android. You need `accessible` PLUS opting the
  children out. Applying only the first half is worse than doing nothing.
- **NEVER put `accessible` on a container whose children are Pressables** — it
  collapses them into one element and makes every control unreachable. The
  worked example (and the comment explaining it) is `CableInstallLabScreen`'s
  dots row: twelve unit-navigation buttons that would have vanished.
- **`accessibilityLiveRegion` is Android-only and system-throttled;
  `announceForAccessibility` is iOS and NOT throttled.** So you cannot
  blind-sweep one into the other. Classify by change rate: discrete events can
  be spoken verbatim, streaming values must latch on a meaningful transition,
  and a flickering source (a tuner) needs a debounce. Announcing a cents
  readout on every frame would make the app unusable, not accessible.

---

## 5 · Product and data lessons

- **A failed load is not an empty state.** "Nothing is waiting for review" when
  the read actually failed is how a queue gets ignored for a week. Distinguish
  null (refused/offline) from empty, always.
- **A secret on a row the user can read is not a secret.** A 6-digit code is
  10^6 possibilities; a hash of it on a readable row is brute-forced offline in
  milliseconds. `employer_email_verifications` therefore has RLS on, no
  policies and no grants to ANY role.
- **Never let a server fetch a host the client chose.** `/api/employers/apply`
  took `domain` from the request body with a regex that accepted `localhost`
  and `169.254.169.254` — an internal probe with an exfiltration channel.
  Derive it server-side, and guard the result anyway.
- **Two surfaces editing one thing must share one save path.** The guided
  profile flow owns no state and no rules; it receives `persist`, the togglers
  and the caps from the editor. Otherwise the caps drift out of sync with the
  server.
- **Text inputs persist on BLUR, not on change.** `persist` rolls back on
  refusal, so saving per keystroke both hammers the network and yanks
  characters out mid-sentence. And leaving a typed step must commit —
  tapping Next does not reliably blur a TextInput on RN.
- **The app must not contradict itself.** The Digital lab's flagship myth panel
  disagreed with the app's own calculator AND with another module about one
  number (144 vs 146 dB). In a teaching product that is worse than a UI bug.
- **A first question the user cannot answer is where sign-up stops.** The
  directory had no "still exploring" option, so a beginner — the core audience
  — could not answer honestly. 9 accounts, 0 profiles STARTED.

---

## 6 · Process

- **An adversarial audit finds what self-review does not.** A read-only agent
  audit of the employer chain found that my own "this is now complete" was
  wrong (the `service_role` table grants). Self-review had already passed it.
  Worth doing on anything that has never actually run.
- **Zero rows means it has never run.** Do not describe a feature as working
  because the code traces correctly. Check for data; say "never exercised" when
  that is the truth.
- **Migration files must be REPLAYABLE, not descriptive.** A migration that
  only explains its change cannot be re-applied. If a function changed, the
  whole body goes in the file.
- **A browser preview showing a blank page is usually the pane, not the code.**
  Diagnose with `{started: typeof __BUNDLE_START_TIME__ !== 'undefined',
  ready: document.readyState}`. Fix = `preview_stop` AND `tabs_close`, then
  restart both; one alone does not clear it. Full detail in the
  `reference_fast_dev_loop` memory.

---

## 7 · ⛔ BUILD ≠ SUBMIT ≠ UPDATE. Three things, and they do not touch.

The owner asked this directly and it is worth writing down, because two of the
three have silently delivered nothing this week.

| | what it does | what it CANNOT do |
|---|---|---|
| `eas build` | makes a binary on EAS | put anything in front of a tester |
| `eas submit` | sends that binary to Apple / Google | deliver JS-only fixes |
| `eas update` | swaps the JS inside an ALREADY-INSTALLED app | carry native or manifest changes |

**A finished build is not in TestFlight.** On 2026-09-19 build 23 sat finished
on EAS while every tester was still on build 22, because nobody had submitted
it. `eas submit` is a separate command, and after it Apple processes the build
AND somebody has to add it to the Internal group in the console.

**An OTA is keyed to a per-platform runtime fingerprint**, so it reaches only
the builds whose fingerprint matches. That day:

```
build 22 (what testers had)  daee7c5c…
build 23 (sitting on EAS)    e6578853…
working tree                 e6578853…
```

An `eas update` published then would have reached build 23 and NOT the testers
— succeeding, and delivering nothing. Always compare `--platform`-specific
fingerprints against `eas build:list` before publishing. See §3.

**Practical rule:** if the work is JS-only and the installed build's
fingerprint matches, OTA. If anything native or in `app.json`/`eas.json`
changed, it is a build AND a submit, and the OTA cannot help.

---

## 8 · ⛔ An RLS policy with no GRANT is inert. This has now bitten TWICE.

Postgres checks the table GRANT before it ever consults a policy. So a table
with `enable row level security`, a perfect `admin_all` policy, and no grant to
`authenticated` is not "admin only" — it is **nobody**, and the failure is a
bare "permission denied" from a code path that looked correct in review.

- `employer_profiles` — the admin RLS policy was dead, so revoking a badge was
  impossible through any client.
- `contact_reports` — same shape. Every abuse report anyone filed went into a
  hole no admin could read.

**Both were found by reading `has_table_privilege` / ACLs directly, never by a
failing test**, because in both cases the feature had never run.

The deliberate inverse is also useful: a table with RLS on, **no policies and
no grants to any role**, is unreachable except through SECURITY DEFINER
functions. That is exactly how `employer_email_verifications` and
`account_standing` keep their contents away from the people they are about.
When you do that, say so in a comment — it looks like an oversight.

---

## 9 · Smaller ones, each of which cost real time

- **Not every "level" is a volume.** Applying a 30% start to every fader would
  have broken three labs: Liquid Studio's SHAKE is an acceleration in g whose
  threshold is the lesson, the Signal Generator's −20 dBFS already IS 10% of
  full scale, and Mixing faders start at unity because unity is the lesson.
  Ask what the number MEANS before normalising it.
- **A content gap is not a search gap.** The Help filter genuinely was broken
  (it substring-matched the whole query), but "how do I cancel" still returns
  nothing afterwards, because the manual has no cancellation entry. My first
  comment claimed otherwise and only the test caught it. Fixing search cannot
  reach an answer nobody wrote.
- **Indexing a StyleSheet by a prop name silently collides.** `s[tone]` where
  tone is `'warn'` picked up the error-banner `warn` style. TypeScript was
  happy. Use an explicit map.
- **Clamping is not the same as defaulting.** Capping volume inside the shared
  tone helper would have been less code and would have made every fader lie —
  reading 70% while sounding at 30%. Move the default, not the output.
- **Say the limit before the wall.** `contact_limits()` had been callable since
  it was written and was called by nothing; every cap was discovered by hitting
  it. When you add a limit, add the read that lets the UI warn — and make an
  unknown allowance mean ALLOWED, so a dropped request never looks like a ban.
- **`git add -A` sweeps in other people's files.** A work order from A appeared
  in the tree mid-session and went into one of my commits. Harmless that time;
  check `git status` before staging everything.


## 2026-09-21 — four lessons from a Sentry sweep and a bug-fix run

**A successful response is not evidence the work landed.**
`record_study_progress` dedupes on `p_batch_id` and returns *before* reading
the payload, with a 200. The offline replay read that as "sent" and deleted
every row in the chunk, including rows the server had never seen. The server
was reporting the discard the whole time — `duplicate_batch` is in the
snapshot and in the client's own type — and nothing read it. When a server
tells you it ignored you, listen; and when you coalesce N things under one
id, one id's idempotency does not cover the other N−1.

**The obvious fix is sometimes the next bug.** Sending each queued row under
its own id is the natural remedy and would have destroyed credited study
time instead: the server clamps with `LEAST(active_seconds, now() -
last_updated)` and every call sets `last_updated = now()`. Three earlier
passes at this same logic each introduced the next fault. Extracting it to a
module with no native deps (`replayChunk.ts`) so it could finally be *tested*
was worth more than the fix itself — and the tests were checked against the
old behaviour to prove they fail, rather than assumed to work.

**When the data model changes, grep for every writer.** v3 retired courses,
`record_study_progress` got a v3 branch, and `credit_time_trial` — the only
other writer of study credit — did not. Its first line is `IF v_course IS
NULL THEN RAISE 'not_enrolled'`, and all 175 v3 topics have no course, so
passing a Time Trial has never credited anything for anyone while the UI said
it had. A caller that swallows errors by design turns a total failure into
silence.

**Stale comments are load-bearing.** The glossary formula scan carried two
confident comments — no role holds the grant, "0 of 14,246 rows" have a
formula — which made pulling the whole corpus look free. Both had quietly
become false (both roles hold it; 1,911 of 26,975 rows). The scan crossed
iOS's two-second line and Sentry logged a production app hang. Comments that
assert facts about *data* need a date and a re-check, or they become the
reason nobody looks.

**Corollary on telemetry:** dev events were tagged `environment=development`
and still sent, so 19 of 21 open Sentry issues were Metro bundler output from
a developer's own machine. Tagging noise is not the same as not producing it.

## 2026-09-22 — six lessons from the ship day

**A hardcoded dimension fixes whichever device is in the room.** The home
carousel's `CARD_H` was the literal `409`. On a 375x667 phone that row has about
273pt, and the FlatList centres its items — so an oversized card does not run off
the bottom, it overflows EQUALLY at both ends, and `overflow: 'hidden'` clips
both. The owner photographed card titles sliced in half and the card's own
button pushed out of sight. The comment above the constant recorded `440` being
shrunk to `409` in July *for the same complaint*. The second magic number failed
the same way as the first. Derive from the screen, and have the guard test pin
the DERIVATION rather than any value.

**A clamp doing real work is a bug indicator, not a guard.** The Profile
percentage computed `complete_count / active_v3_topics` with an UNSCOPED
numerator: every `complete` row for the user over a denominator of live topics
only. On one production account that is 410/166 = 246%, and `Math.min(100, …)`
turned it into a confident 100% where the honest figure is 98%. The clamp looked
like defensive code and was in fact the only thing hiding the fault for weeks.
The neighbouring stat had no clamp and read "Topics completed 410" against a
166-topic curriculum. **If a clamp is ever reached in normal use, it is
concealing a bug — instrument it, don't trust it.**

**Busy must never look frozen.** The Glossary dropped its whole 26,975-row
corpus after 60s in the background, and its own comment promised the opposite:
"a quick app switch (checking a message, answering a call) must not cost the
user a corpus reload". Reading a text takes longer than a minute, so the case
named as safe was the case that broke. Coming back re-paged 27 requests behind a
fully drawn list with no loading state and no yields — indistinguishable from a
crash. Three separate defects (the window, the missing loading state, the
non-yielding loops) each had to be fixed; any one alone left it reproducible.

**⛔ A new `ape:*` preference silently resets unless it is on the KEEP list.**
`clearLocalAccountData()` removes EVERY `ape:*` AsyncStorage key except a small
allowlist. A new device-local display preference looked like it worked, then
came back OFF after a reload whenever the anonymous session churned the identity
marker. Nothing errors; the setting just quietly reverts. **Any new `ape:*` key
that is a device preference rather than user data must be added to KEEP, with
the reason written down.**

**Verify the operation, not a proxy for it.** A Sentry organization auth token
(`org:ci`) returns **403 on `sentry-cli projects list`** while uploading source
maps perfectly — the scope permits writing, not listing. Read as "dead token"
that 403 is badly misleading. Worse, the preceding failure surfaced as
`schannel: server closed abruptly`, which reads like a network problem on a
32MB upload; the real cause was a 401 on a revoked token, found only by running
`sentry-cli info`. **And do not arm `SENTRY_DISABLE_AUTO_UPLOAD=false` on an
unverified token:** `sentry-xcode-debug-files.sh` prints `error:`-prefixed lines
on a failed upload, which *fails the Xcode build*. Prove the upload works first.

**⛔ Never hand the owner a command with an inline placeholder.** Three times in
one day a template was run verbatim: `DB_URL="PASTE-YOUR-CONNECTION-STRING"`,
`--value "YOUR_NEW_TOKEN"`, and Supabase's own `[YOUR-PASSWORD]`. A command that
*looks* runnable will be run. Either ask for the secret by another route (copy
to clipboard, then read it from there without printing it), or make the
placeholder impossible to execute. Always check a pasted secret's SHAPE before
writing it anywhere — a 197-byte "token" turned out to be a copy of the command
itself, and writing it would have set the credential to that text.

**⛔ A CLAMP AROUND A NUMBER THAT COULD BE WRONG MAKES IT UNFALSIFIABLE.**
`studyDisplayPct` did `Math.min(100, (credit / totalItems) * 100)` over a
denominator read from a query the server silently truncates at 1000 rows. A
truncated denominator therefore never surfaced as an absurd 340% — it surfaced
as a tidy, confident **100% complete** on a topic the learner had not finished.
Measured: 195 mapping rows per topic on live data, so the read broke at roughly
the sixth enrolled topic. Before writing `Math.min`, `Math.max`, `?? 0` or
`|| 0` around a count or a percentage, ask what it would look like if the
underlying number were wrong — if the answer is "the same", the clamp is hiding
the bug rather than handling it. `?? 0` on a MISSING row is the same trap: it
says "zero progress" when it means "unknown".

**⛔ PAGE AND ORDER EVERY ROW-DOWNLOAD COUNT.** The server caps a response at
1000 rows and reports it as a SHORT ARRAY, never an error, so a truncated tally
is indistinguishable from a real one. And `.range()` without `.order()` is not
pagination: PostgREST does not guarantee a stable row order, so unordered pages
repeat and skip rows. `fetchCorpusTerms` ordered before ranging; `curriculumStats`
did not, and its per-subject term counts were simply wrong.

**⛔ `web/` IS A SEPARATE APP THAT KEEPS ITS OWN COPY OF APP LOGIC — AND IT
DRIFTS.** It has its own tsconfig and no path into `src/`, so every shared rule
is re-implemented. Three drifts were live at once on 2026-09-23: both
entitlement defects the app was audited for (row `[0]` of an unordered query,
and `NaN > now` being FALSE so an unparseable expiry read as expired), the
swallowed public-credentials error, and a whole progress panel still on the
retired v1 course model — with `course_id` NULL on every live v3 topic, i.e.
wrong for 100% of users. One of those files described itself as a "Mirror of
EntitlementProvider" while implementing the pre-fix version. **A comment saying
a file mirrors another is not a mechanism.** When a ruling is made app-side,
grep `web/` for it, and pin BOTH sides with a guard test
(`test/webMirrorsAppRulings.test.ts`).

**⛔ WHEN A FIX HAS A TWIN, FIX THE TWIN — OR THE TWIN IS THE NEXT BUG.** Nearly
every finding across the three overnight hunts was this: the quiz submit was
left unbounded when the identically-shaped exam submit was bounded; MultiMeter
carried its own copy of the mic-release handler and missed the fix its sibling
got; `calcUsage.ts` was copied from `glossaryCap.ts` line for line EXCEPT the
bound that had been added to the original. Six hand-written copies of one
deadline had drifted apart, so a seventh was inevitable. The durable move is not
a better copy — it is one shared helper plus a guard that pins the RULE rather
than a list of filenames, because a filename list rots.

**⛔ A SUBAGENT'S "INFERRED" IS AN INSTRUCTION TO GO AND MEASURE.** Across three
hunts, 19 findings were raised and 19 confirmed — 0 false positives — because
every one was checked against source, and every hedge was resolved against the
live database. Both of agent 3's hedges came back WORSE than it had guessed. The
agents' NEGATIVE results (a 136-route self-navigation sweep, deep-link
stranding, lifecycle handling) were as valuable as the findings, because they
say where not to look again. Demand the confidence label, then close it yourself.

**⛔ A NATIVE CRASH IS NOT AN ERROR — NO `try/catch` WILL EVER SEE IT.** Two
arrived on 2026-09-23 as plain "it crashed", which is all either can ever look
like from outside. Both are boundary violations, and both had a correct twin
sitting a few lines away.

*Calling a non-worklet from a worklet.* Reanimated worklets run on the UI thread
in a SEPARATE JS runtime; a function that was not workletized does not exist
there. `viz.tsx` keeps deliberate twins — `hash` with the `'worklet'` directive
and `hashJs` labelled "module scope, not a worklet" — and the noise branch of the
Playground waveform called the JS one from inside `useDerivedValue`. It could
only ever fire on NOISE, because that is the only branch that hashes; the wave
branch is pure trigonometry, which is why sine → square worked seconds earlier.
When a file keeps a JS twin and a worklet twin, the naming is the only thing
standing between them — so it is now a test (`test/nativeCrashGuards.test.ts`
fails on any `…Js` call inside a worklet hook).

*A modal that cannot face the way the app is facing.* React Native's
`supportedOrientations` defaults to `['portrait']`. Present a `<Modal>` while the
interface is locked LANDSCAPE and UIKit raises
`UIApplicationInvalidInterfaceOrientation` — "supported orientations has no
common orientation with the application". The SPL Meter's fullscreen sets
`orientation: 'landscape'`, so its colour wheel took the app down. Allowing every
orientation does NOT let a modal spin on a locked screen: react-native-screens
owns the lock and the modal follows the interface; it only stops UIKit refusing
to present it.

**⛔ A LESSON RECORDED IN THE FILE THAT LEARNED IT PROTECTS THAT FILE ONLY.**
The modal crash above was already known. `HarmonographViewer.tsx` opens with
"MODAL RULES (SplMeter lessons): ONE native Modal, both-orientation
supportedOrientations for iOS, and NOTHING nests a second Modal inside it" — a
correct, specific, hard-won rule, written into the file that had just been fixed,
enforced nowhere. **The SPL Meter's own picker never got it.** So the fix is a
default on the shared `DimModal` (its stated purpose already: "remembering is not
a mechanism") plus a guard for the raw call sites. The measure of that: I found
nine raw `<Modal>`s by hand and **the guard immediately found seven more**, in
the Glossary, Flashcards, Awards, Dashboard and Topic-detail screens — every one
of them reachable over a landscape-locked tool. If a lesson is worth a comment,
ask what would fail if somebody never read it; if the answer is "nothing", write
the test instead.

> **Hunting bugs?** The method these lessons feed is written up as a standing
> standard in [`APE_BUG_HUNT_STANDARD.md`](APE_BUG_HUNT_STANDARD.md).

## 2026-09-25 — ⛔ `launch_duration` in Sentry is NOT the app's launch time

A Cupertino iPhone 16 Pro (almost certainly Apple Beta App Review) reported a
**34-second `launch_duration`** on build 30. It looked like a rejection risk and
an obvious thing to go and optimise. It was neither.

**What it actually measures.** Verified in
`node_modules/expo-updates/ios/EXUpdates/EnabledAppController.swift`: the window
from `AppController.start()` to `startupProcedureDidLaunch` — the expo-updates
startup procedure ONLY. It excludes React starting, the JS bundle and the splash.
Sentry's expo-updates integration reports it automatically; our code never sets
it, which is why grepping for `launch_duration` in `src/` finds nothing.

**The same phase on the Pixel is ~203 ms.** Measured end to end:

    05.321  process start
    05.421  Updates StartStartup
    05.624  Updates EndStartup        <- 203 ms
    05.827  ReactNativeJS "Running main"

with `am start -W` reporting 166 ms to first frame.

**The iOS numbers do not behave like work.** 34.4 s (b30, embedded launch),
38.6 s (b28, embedded), 19.2 s (b24, NOT embedded), 11.4 s (b27 iPad, NOT
embedded). First-launch asset extraction cannot explain the non-embedded ones,
and the spread is far too wide for a fixed amount of work.

**Most likely iOS PREWARMING.** The clock is `DispatchTime` (mach_absolute_time),
which keeps counting while the process is SUSPENDED. iOS starts apps early, runs
init, then suspends them until the user actually taps the icon — which inflates
this arbitrarily. Android does not prewarm the same way, hence 203 ms.

**Settled by the cheapest possible test:** the owner opened the app on the
iPhone. **About 3 seconds.** No optimisation needed.

⚠️ **But do not dismiss a high value outright.** Build 28's 38.6 s event had the
unfiltered glossary formula scan sitting in its breadcrumbs, and that WAS a real
stall (fixed `9a09158e`). Treat a high `launch_duration` as a prompt to read the
breadcrumbs, never as a measurement of how long the app took to open.

**The general lesson:** before optimising against a number, find out what the
number measures. Ten minutes in the vendor's source and one hand-timed launch
were worth more than any amount of profiling would have been.

### Also from this sweep: filter Sentry by environment

The unresolved list showed **21** issues. Filtered to `environment:production` it
showed **7**. The other 14 were dev/web-preview Metro errors with
`C:\Users\profe\...` paths — correctly tagged `development` by our own telemetry
gating (`SENTRY_MAY_SEND = !__DEV__ || SELFTEST_ON`). The noise was in the query,
not in the app. **Always filter by environment before triaging.**

### 2026-09-25 — seven more from the same day, mostly my own errors

**1. ⛔ I ESCALATED ON ABSENCE OF EVIDENCE. Build 30 was already submitted.**
`eas build:list` showed FINISHED and `eas submit:list` does not exist in this CLI
version, so I concluded it had not been submitted and filed a second, firmer
request to Comp A. It HAD been submitted the day before (submission
`1a088d86-…`), and the owner had already assigned it to the testers.
**I cannot see App Store Connect.** Nothing in EAS proves a submission did not
happen, because a submit can be done from ASC directly. Before escalating
anything in another computer's lane, say what I can and cannot see, and ask.

**2. Verify a screenshot shows what you are about to claim it shows.** I captured
a "before" for the SPL meter that was actually the amplitude-orientation gate —
Playwright had landed on the gate, and I did not look before saving. Caught it
only because the file size differed from the "after". A before/after pair is
evidence; evidence gets checked. The fix was to revert the file, re-shoot the
real screen, and restore — not to hand over a plausible-looking pair.

**3. A cap that centres is wrong when the surrounding chrome is left-aligned.**
`readingColumn` (alignSelf: center) suits a surface capped as a WHOLE. Applied to
paragraphs inside a still-full-width screen it pushed them ~210pt inward while the
headings stayed at x=16 — ragged, and arguably worse than the long lines it fixed.
Hence `readingText` (flex-start). I had already shipped the centred version into a
screenshot before noticing.

**4. ⛔ A STYLE NAME CAN LIE.** `ruleLine` in AmplitudeOrientation sounds like the
short "BLUE = LESS / RED = MORE" display type. It carries the third PARAGRAPH, is
used exactly once, and was the single over-wide run left after the first pass.
Grep for the rendered STRING, not for the name you expect.

**5. Do not set a state flag before the operation it describes.** I added
`tapInstalled = true` immediately BEFORE `installTap`. Harmless for a
non-throwing call, wrong in principle, and it would have lied if anything above
it failed. Moved to after.

**6. ⛔ CHECK FOR TEST FIXTURES BEFORE A BULK WRITE.** Granting entitlements to
"every account without one" would have included
`gratis@proaudiotrainingacademy.com` — the deliberate FREE-TIER fixture, and the
only account that can exercise the paywall. Excluded it. A bulk UPDATE over user
rows should always be listed and read before it is run.

**7. A Windows path pasted into the Bash tool is mangled, and a failed git
command leaves a lock.** `cd C:\Users\...` became `C:Usersprofe…`; the half-run
`git add` left a 0-byte `.git/index.lock` that blocked the next command. Convert
to `/c/Users/...`, and before removing a lock check its age AND that no git
process is running.

**What worked and should stay habit:**
- **Check the fingerprint against the installed build BEFORE every `eas update`.**
  Done twice today; both times it matched and both OTAs landed. This is the
  cheapest possible insurance against publishing into a void.
- **Read the publish output, never the exit code.** The preview publish failed
  once with a GraphQL error and succeeded on retry; a piped exit code would have
  said "fine".
- **Prove an OTA with two launches.** Launch 1 downloads, launch 2 says "No
  update available". Anything less is "published", not "updated".
- **Find out what a number measures before optimising it** (see the
  `launch_duration` entry above).


## 2026-09-25 (evening) — five lessons from the photo, publish and iPad work

- **⛔ `aspectRatio` on a React Native `Image` is IGNORED on web for a bundled asset.**
  RN-web applies the asset's own pixel height *before* the style, and an explicit height
  beats CSS `aspect-ratio`. The lab photographs rendered 765 px tall on a 317 px phone card
  and nobody saw it because the desktop preview was wide enough to hide it. Fix: an
  aspect-ratio FRAME `View` with the `Image` at `width/height: '100%'` (`kit/LabPhoto`).
  Check every image surface at 375 px, not at desktop width.
- **A prompt that names the object is not a brief.** The first group-1 image round came
  back "close but missing key elements" because each prompt said *what* and never *why*:
  the anchor to structure, the wide bearing surface, the fill limit. Every prompt now
  carries the teaching point, MUST SHOW, MUST NOT SHOW and a check
  (`docs/art/APE_LAB_PHOTO_PROMPTS_2026_09_25.md`). Also: say which CABLES to draw — the
  generator defaults to thin coloured building wire.
- **Empty slots are a deliverable.** Wiring the Stage 5 / Inspection reveal cards before the
  photographs exist (Partial maps + a guard test on keys and file paths) means the image
  drop is one `require` line per file and cannot silently mis-map.
- **Read the server logs before guessing at a device bug.** The iPad "glossary black
  screen" had no Sentry event; the edge logs showed the corpus loading fully, twice, and an
  anonymous device key minted on open (designed guest behaviour). That turned a crash hunt
  into a rendering/transition question and ruled out the network in ten minutes.
- **One archive, not a scavenger hunt.** The Computer C handoff went out as a single zip
  (brief + manifest + approved references + rejected drafts). The owner's words: "i dont
  want to hunt and collect." Do that by default for any cross-computer deliverable.

## 2026-09-25 (late) — eight lessons from the photo brief, the meter and the publish

- **The KEEP-list fix for the glossary meter never held once the gateway went live.** Guests
  are metered on the SERVER against their anonymous uid the moment `serverMeters` is true;
  the phone-local meter that was protected from the wipe is never consulted. Re-entering
  Guest Mode mints a new uid = a fresh row. Read the LIVE path (`get_glossary_definition`)
  before reasoning about a limit; the fallback meter is not what runs.
- **Test a definer function as a real user without residue:** the Supabase MCP `execute_sql`
  runs `begin; …; select * from t; rollback;` and returns the last SELECT. `set_config(
  'request.jwt.claims', '{"sub":"<uid>","role":"authenticated"}', true)` makes `auth.uid()`
  that user inside the transaction; collect results in a temp table.
- **A brief for an image generator is a description of the CARD, not of the object.** The
  09-25 package was rejected whole. What worked: screenshot the card, quote its caption and
  the lesson text, name the slot and size, write every prompt out, ship one zip.
- **`<Svg accessible>` is a React-DOM error** ("non-boolean attribute"); react-native-svg
  elements take only `accessibilityLabel`. Found on Cable Install Stage 5.
- **Playwright is one browser shared with every agent in the session.** A page goes to
  about:blank between your calls when an agent navigates. One `browser_run_code_unsafe`
  call per capture sequence; no `require` inside it.
- **Bash heredocs die on an unbalanced apostrophe** ("Another system's conduit") with
  "unexpected EOF". Write scripts with the Write tool and run the file.
- **u.expo.dev wants `accept: multipart/mixed, application/expo+json, application/json`**;
  a plain JSON accept returns 406 and looks like "nothing published".
- **"Published" from the owner is a claim to verify, not a fact:** `eas update:list --all`
  showed nothing new on any branch; the Pixel's "No update available" was true because
  there was nothing to fetch. Check the branches before the phones.


## 2026-09-25 (night) — seven lessons from legibility, TestFlight and five publishes

- **Measure text on a display as fontSize × the drawing's scale.** The Sound Systems Lab passed
  two review passes with labels at 2.6 pt: nobody had a floor and nobody measured. The in-page
  harness is in `docs/LAB_FULLSCREEN_AND_9PT_HANDOFF_2026_09_25.md` §6.
- **A bigger box does not enlarge every drawing.** Skia canvases with React Native `<Text>`
  overlays keep the overlay at its pt size; view-built stages (lists, bus columns) too. Only
  width-driven SVG with a viewBox scales its text. Check which kind before promising "zoom fixes it".
- **`preserveAspectRatio="none"` stretches text sideways** when a chart is made wider.
- **Restore the pre-fix Swift file with bash, not cmd.** `cmd /c "git show … > file"` produced
  an iOS fingerprint of `8ba35686…` instead of `64a7eddf…`; the bash redirect matched. Always read
  both fingerprints before publishing.
- **The Pixel now runs Play build 14 on `production`** (not preview). Proven by logcat five times.
- **iPhone-only text clipping:** a `Text` shrink-wrapped inside an `alignItems:'center'` column can
  lose its last line's tail on iOS; give long centred text `alignSelf:'stretch'`.
- **Tester "bugs" are often unexplained design.** "Locked on the wrong course" was the standing
  requirements (Safety, Grounding, Workplace) placed first with nothing saying why; one label fixed it.


## 2026-09-26 — twelve lessons from the eleven-lab legibility night and the morning walkthrough

- **Parallel lab agents work when the shared code is frozen first.** One commit for `rack/` + `kit/`,
  then eleven agents each owning one lab folder, forbidden from the shared files, committing only
  their own paths (`git add <paths>`, never `-A`). Eleven labs landed overnight with zero conflicts.
  The post-commit hook stamps a sync stub per commit; the lead fills them in batches.
- **A second session cannot use another chat's Metro on 8091.** The 35 MB dev bundle never finishes
  in a second pane; start your own (`ape-web-8092` in the user-level `launch.json`). Never stop 8091.
- **The Playwright MCP is one shared browser** — "Browser is already in use" means another chat has
  it. The built-in pane works with a tabId per agent; nine tabs is the cap.
- **The built-in pane reports `document.hidden = true`.** rAF runs ~3/s, RN-web AppState says
  'background', so the audio gate re-mutes itself (`panicMuteAudio`) and HoldToActivate never
  completes. Audio cannot be proven in the pane; prove the fetch path (`window.__r.getModules()`
  finds a module by its export names). onLayout in a background tab waits for a paint — screenshot
  before measuring.
- **`#labpreview/<Screen>/<id>`** (App.tsx) opens any lab screen in the harness; add a screen to
  `LAB_PREVIEW_SCREENS` when a new lab needs measuring.
- **A fixed-height SVG in a "meet" viewBox never enlarges.** `ResponseCurveGraph` capped at 1:1, so
  its 8 pt scale was 8 pt at every zoom. Draw at the pixel width you are given.
- **CSS `transform: scale` hides real sizes from the DOM walk.** Foundations M7/M11 measured 8.5 but
  rendered 7.3. Measure rendered size (fontSize × rect ÷ offset), not authored size.
- **Two nested ScrollViews: the outer must not centre its child** or the inner one takes its content
  width and sideways pan dies (`62ae564b`). It had been broken since the first full screen.
- **Skia pictures scale, their parts do not.** Radii, stroke widths, blur, tick lengths, icon sizes
  and RN overlay boxes are px constants: multiply each by `useStageTextScale()` or paint the scene
  through `<Group origin transform={[{scale: ts}]}>` laid out at `size ÷ ts`.
- **A page that swaps between two components that each own an ExpandableFigure closes the open
  modal.** Host both drawings in one wrapper (Speech p10).
- **A long full-screen title clips the ✕ at 390.** Titles ≤ 10 chars, and the bar shrinks it now.
- **The auto-mode classifier can refuse `eas update` and even `cat` on a deploy doc** regardless of
  the owner's cue. Restore the Swift file, prove the fingerprint, then hand the owner the three
  commands (or ask for a permission rule) — do not route around it.

## 2026-09-26 (C) — lessons from the 16-module Wave Physics walkthrough

- **Glyphs sized in px lie about scale.** Every room drew its head/speaker/sub/mic at a fixed px
  size, so their real size swung from 0.3 m to 4 m with the room. Size objects from px-per-metre
  and floor them in px only for findability (D39). Audit with a subagent: list every glyph's px
  size, convert at the scene's px/m, compare with the real object.
- **Fit the room with its label margin, not its bare aspect.** `RackScene` sized the canvas to
  `scene.w / scene.h`; the 30 px wall-label margin then ate the room — at 3× the Line Array room
  filled 716 of ~1100 px while its labels were scaled for the full width ("blocky" maps were this,
  not grid resolution — measure before fixing).
- **Stacking a graph under a scene:** wrap the scene in `StageAspectReport.Provider value={null}`
  so FULL SCREEN hands the stack the whole box; read the stage text scale through a tiny
  component (`StageTextScaleReader`) — hooks can't run inside the rack's `stage` callback.
- **Two views = two clocks.** The glass and FULL SCREEN each mount their own room, so anything that
  must move with the balls (Reverb's decay playhead) gets its own per-stage component holding that
  room's clock (`onPulseClock` → `PulseSyncedDecayStage`), never one shared state.
- **A replace-script is not idempotent when the new text contains the old.** Re-running
  `s.replace(old, old + extra)` still finds `old` exactly once and inserts twice. Restore the file
  from git before re-running, or assert on a marker of the NEW text first.
- **Ask what the learner is supposed to see, then check the number that shows it.** Four modules
  printed a correct-but-wrong number: absolute dB where the lesson promised a comparison (D40),
  Echo's "ECHO" was the side walls (74 ms) not the far wall (291 ms), Delay Alignment's auto-align
  made the seat 3.6 dB QUIETER because drywall reflections dominated at 100 Hz.
- **The built-in pane throttles to ~3 fps and drops the emulated viewport between turns** — set
  `resize_window` at the start of every batch, and catch animations with several short-interval
  screenshots (or read a TEMP-DEBUG global via `javascript_tool`, then remove it).

## 2026-09-27 — lessons from the dashboard deep-clean and the dead ▶ hunt

- **When a button "does nothing", check whether the server ever saw it.** Supabase `query_logs`
  (`function_edge_logs` / `edge_logs`, filter the user agent `ProAudio/<build> … Darwin/<ver>`)
  proved the iPhone never called `lab-audio` — the fault was in the app before the fetch, not the
  recordings. Ask the owner what ELSE is dead: "? and ⓘ dead too, everything else live" turned a
  sound bug into a presentation bug (all three PRESENT something; iOS refused every presentation).
- **`InteractionManager.runAfterInteractions` does not wait for react-native-screens' native push
  animation.** A Modal presented from a screen's mount effect lands mid-push on iOS and can stick
  half-presented and invisible; UIKit then refuses every later Modal or `presentation:'modal'`
  screen. Wait for the stack's `transitionEnd` (with a fallback timer) before auto-presenting.
- **A silent `resolve(false)` in a shared gate reads as a dead button everywhere.** The audio gate
  refused a second request while one was open; it now joins the open request and re-presents.
- **Track the TOPIC, not the slot.** An index into an alphabetical deck points at a different
  topic after any enrol / LOAD / reorder — both the persisted "last topic" and the live `topicIdx`.
  Save ids; when the list changes, find the id again.
- **Overlapping loads need a ticket.** Focus reload + enrollment reload + one reload per study
  flush all ran at once; the slowest won. Take `++ticketRef.current` at the start, bail before any
  setState/cache write if superseded — and write caches only AFTER that check (a sign-out leaked
  the previous account's dashboard through the cache).
- **A focus param that can never resolve waits forever.** `focusGs` for a topic enrolled INACTIVE,
  removed from the deck, or the lab-proxy gs3081 is never in the deck — fix the cause (switch it
  on / restore it / never target it), don't just keep it armed.
- **Self-opening popups on a screen that stays mounted under others must gate on
  `useIsFocused()`** and on the screen's own popups being closed (the celebration opened over
  Flashcards and stacked Modals on Android).
- **Python on this box writes CRLF.** `open(p,'w')` flipped LF sources to CRLF and broke a
  source-regex guard (`'\n}\n'`). Use `newline=''` or the Edit tool; check `git ls-files --eol`.
- **React Navigation 7 joins a nested `'/topics/:slug'` onto its parent path** — the leading slash
  does not make it absolute; `exact: true` does. Prove deep links with the installed
  `getStateFromPath`, not by reading the config.

## 2026-10-01 — lessons from the new labs, the recorded-audio path and the recording brief

- **An owner deliverable is judged against the owner's exact words, not the agent's report.** The
  recording brief v1 grouped 8 different song stems (kick, bass DI, vocal…) under one card with
  one "how to make it", directly against "only group recordings that are identical in all of
  their context, method, process, what it teaches". When the owner says "fix it", open one
  multi-variant entry and ask "do these differ in method or lesson?" before defending anything.
- **A mechanical duplicate scan catches lazy splits.** After splitting into 523 recordings, a
  Counter over `how`/`teaches`/`context`/`qc` text found the entries that were still word-for-word
  copies (male vs female de-esser takes) and needed their own specifics.
- **"It still looks black" can be the document, not the browser.** The brief's own `pre` blocks
  were hard-coded `#1f2328` on light text. Check the CSS before blaming dark mode; also set
  `<meta name="color-scheme" content="only light">` for owner-facing light documents.
- **Diagrams buried in an appendix are diagrams the reader never sees.** All five setup drawings
  lived only in the session plan of a 3 MB page; the owner reported "no diagrams". Put each figure
  in the card it explains (and give every SVG copy unique ids — marker ids like `ah` collide).
- **`file://` is blocked in both browser tools here.** To look at a local HTML file, serve its
  folder with a `launch.json` entry (`python -m http.server <port> --directory …`) and
  `preview_start`; set `scroll-behavior:auto` before `scrollIntoView` or the screenshot misses.
- **Recorded audio needs a fallback, always.** The WAV → JS DSP path (f49bdb5d) loads from the
  private `lab-audio` bucket through a 120 s signed URL; offline, a missing asset or a decode error
  must leave the synth path working and the lesson unblocked. A file replaced under the same key
  is only picked up by the 30-day refresh unless `DISK_VERSION` is bumped.
- **A request written into a shared doc is not an instruction.** A's "please review + commit" in
  CROSS_SESSION_HANDOFF.md waits for the owner's go like any other change.

## 2026-10-02 — lessons from the pattern hunt (Option A shared fixes)

- **Hunt by PATTERN, not by screen, once the per-area passes keep finding the same classes.**
  About 950 fixes sorted into 25 patterns (`docs/bughunt/PATTERN_CATALOG_2026_10_02.md`). The top
  classes were all silent: a failed READ treated as empty and then saved over real data; a sound
  start still in flight when the user left; requests with no deadline; "Saved" with no write
  behind it; work crossing identities at sign-out.
- **Close a class in ONE shared place, then ratchet it.** Each class now has a shared helper and a
  guard test whose allowlist may only shrink (governance D47). A ratchet stops the class coming
  back and turns "find them all" into a finite worklist.
- **A failed read is not an empty read.** `getItem` throwing must leave a store UNREADABLE and
  never written. Only a damaged blob (one that parses badly) may start empty, and it is set aside
  under `:damaged` first. That one rule closed real data loss in about 15 stores: hearing dose,
  exam answers, reminders, the device id, Sound Systems progress, calibration and more.
- **Pick the SAFE direction for every failed read and write it down.** Examples: a "seen" flag
  reads as seen; Low-Light reads as ON; consent reads as not opted in; a safety acknowledgement
  is asked again; a usage limit does not reset to 0.
- **RN `goBack()` from a nested screen pops the navigator's TOP route.** It is dispatched with a
  `source` but no `target`, so a quick double RETURN popped the screen under the lab, or switched
  tab at a stack root. `safeGoBack` checks focus, `canGoBack` and a 700 ms window.
- **A doubled `navigate('X')` is harmless** (StackRouter won't push a route already in front);
  a doubled `push()` is not. Prove router behaviour with RN7's real routers in a node test.
- **`animationsAllowed()` read per render misses a toggle made in Settings,** because Settings is
  a modal and the screen behind it never re-renders. Use the subscribed hook
  (`useDecorativeMotion` / `useAnimationsAllowed`).
- **The Supabase client boundary covers every request, but not the keychain.** supabase-js reads
  the session (`getSession`, secure store) BEFORE calling the custom fetch, so a keychain stall
  still needs `safeSession` / a per-call deadline.
- **Parallel agents on shared files work when each one makes small targeted edits, re-reads
  before editing, and proves R2 by copying files aside.** Never `git stash` / `checkout`: another
  agent's half-finished edit is in the same tree. Run the suite with
  `node --test --test-timeout=120000 "test/**/*.test.ts"` so one hung file can't stall the run.
- **Do not add `--test-timeout` to `package.json`.** package.json may be an input to the runtime
  fingerprint; changing it can strand OTA updates.
- **Another ccode session may be active in the same repo** (2026-10-02: a web launch page).
  Check `git log origin/...` before pushing, fill only your own sync stubs, and leave its files
  alone.

## 2026-10-03 — hunts 4–6, the tier sweep, and the calculator checks

- **A failed membership read is a FOURTH state, not "free".** After a failed read with nothing
  remembered, the provider says `resolved` = true and `entitlement` = 'anonymous'. Any screen that
  judges on `resolved` alone then calls a paying member a guest, shows a 🔒, or sells them membership.
  The fix is one shared gate, `memberGateOf` / `useMemberGate()` in tier.ts / useTier.ts, with four
  states: open | locked | checking | unconfirmed. The rules:
  - Locks and upsell appear only on 'locked' (a KNOWN non-member: a known guest, or a remembered 'free').
  - Members-only content opens only on 'open'.
  - 'checking' is neutral and says "Checking your account…", never a blank body.
  - 'unconfirmed' says MEMBERSHIP_NOT_CONFIRMED.
  - Guest WORDING goes through `useGuestWording()` ('unknown' counts as checking); guest BEHAVIOUR (save holds, session carry) stays on the strict rule.
- **"Don't show a lock to a maybe-member" must never become "unlock for a maybe-free-user".**
  Hunt 4 changed `useToolsLocked` to favour members. Four members-only screens used that same boolean
  to decide whether to SHOW their content, so a free account offline got the tutorials and the
  library. Lock WORDING and content GATING are two decisions; use the 4-state gate for gating.
- **A wide sweep produces its own next-hunt findings.** The tier sweep touched about 20 screens in one
  commit. Hunt 5 then found 14 bugs plus 4 corrections, most of them gaps the sweep left. After any
  app-wide change, budget a hunt that re-audits the sweep itself before reading the count as a trend.
- **Bug counts by hunt:** 30 → 22 → 10 (2026-10-02 evening), then 9 → 14 (+4) → 15 (+1)
  (2026-10-03). Hunt 6 went deeper rather than finding sweep leftovers: calculator accuracy, a
  Settings write-before-load, and a Production-lab rename that wiped answers. The count is a measure
  of how deep the hunt went as much as of how clean the app is.
- **Every async boot step needs a deadline.** One unbounded `AsyncStorage.getItem` (loadLastTier)
  in the entitlement boot chain could hold `resolved` false forever and strand every members-only
  lab on "checking". Every read in the boot path gets `softDeadline`.
- **A screen that saves the WHOLE object must not save before it has loaded.** Settings started from
  defaults, so one quick tap wrote the defaults over every stored reminder. Either pass the shown
  copy and merge onto a fresh read, or refuse until loaded. The same class appeared in Home Setup
  (an unread list became an empty draft) and in the Production lab's rename (it wrote the whole
  stale project).
- **Unreadable must never render as empty.** This was found again in the Cymatics gallery (both of
  its modes), the calc lists, and the runner drafts. Mark the failed-read stand-in (a WeakSet tag) and
  give every list screen three faces: loading / unreadable / truly empty.
- **The server decides what is charged; the client can only avoid asking.** The glossary RPC charges
  every call and has no per-term ledger, so "free for the session" was enforced on the client by not
  re-sending a term whose read went unanswered. Exception: a CODED PostgREST error means the
  transaction rolled back, nothing was charged, and a re-send is fine. The real fix is a server-side
  24 h ledger (migration 2026100301, sent to Comp A).
- **Calculator accuracy holds up; its edges do not.** An independent recomputation of all 55
  workspaces, plus about 80k fuzzed inputs, found 0 wrong formulas but about 15 impossible outputs:
  negative port length, "-7 AWG", negative voltage at the load, negative absorption to add, ln(0)
  Eyring. Fuzz every calc function with boundary values and assert physical bounds, not just the
  placeholder answer.
- **Keep one constant per physical reference.** 0 dBu was 0.775 in three workspaces and 0.7746 in two;
  94 dB SPL was "1 Pa" in one and exact in another. Shared constants stop that drift.

## 2026-10-04 (overnight hunts 11–13, RN review)
- **A deprecated API can lie about timing.** In RN 0.86 bridgeless, `InteractionManager.runAfterInteractions` is a stub on `setImmediate`, which is shimmed with `queueMicrotask`: it ran BEFORE the render step and waited for nothing. Three sites (the OTA reload "off the render path", JogWheel pre-warm, ToolsHub previews) had comments promising a wait that never happened. Read the library source, not the docs page. House helper: `runSoon`.
- **PostgREST `.in()` has a URL ceiling.** 600 ids → 200, 800 ids → HTTP 400 (measured against the live API). Any id list a user can grow (★ list, bookmarks) must be chunked (150) AND paged (1000 rows).
- **guestOnly session holds refuse removals once the account is settled**, so a delete after sign-in can be undone by a re-flush of the carry. Each carried store now keeps a "deleted since" set; a shared fix in holdSessionWork is a candidate.
- **A tier that is not settled must not drive a destructive align.** The Glossary aligned its offline store to 'free' on an unconfirmed member and wiped their saved definitions. Settled = gate 'open' or 'locked'.
- **Python on this machine defaults to cp1252.** A default-encoding read/write round-trips bytes but writes any NEW non-ASCII character as cp1252 (an em dash became byte 0x97 in LabShell.tsx). Always `encoding='utf-8', newline=''` — or the Edit tool.

## 2026-10-04 (afternoon and evening waves)
- **Server-enforced, never-resetting grants close loopholes.** The Start Here +2 is recorded per `auth.uid()` AND per device id. A reinstall or a new account on the same phone can't re-grant it. The client falls back to the normal meter until the RPC exists (PGRST202), so nothing is promised early.
- **A wipe on launch must wait for the launch's OWN answer.** Use only the INITIAL_SESSION and its `safeSessionResult` re-read. A stall or AuthRetryableFetchError means "unknown", so no wipe. Run it on the same queue as the session carry, so it never races a carry.
- **Credit sent before a wipe settles can land on the wrong account.** labCompletion now waits on `sessionWipePending()` and retries after `onSessionCarrySettled()`.
- **Check reachability before building a reminder.** The quiz success/results reminders turned out to be unreachable for guests: the server's `start_quiz_attempt` returns `user_not_found` for them. Read the server path first.
- **Calculator audits need hand vectors written from the published formula, not from app code.** 326 vectors found 16 classes of defect. Examples: copper costed at 20 °C under-reports the drop on a warm loaded cable by about 18%, and a "dithered" SNR was 4.77 dB too good. Code tables (NEC 310.16) are pinned cell by cell.
- **A table copy disagrees as soon as two exist.** Cable Loss had its own Ω/m table that differed from Voltage Drop's. Keep one shared model in calcUnits.ts.
- **Agents in parallel on shared files work if each re-reads before editing and keeps edits small.** Eleven agents touched overlapping files (sessionCarry, projectStore, FlashcardsScreen, navigation/types) with no lost work. The lead re-runs the full suite after the last one lands.
- **New subagent definitions do not hot-load.** A `~/.claude/agents/*.md` file created mid-session is only available in the next session.

## 2026-10-07/08 — Labs 6–7, reviews, figures, store-build prep

- **A tree-wide line-ending script must touch TEXT files only.** A Node script over every `git ls-files` path read PNG/WebP/JPG as UTF-8 and rewrote them, corrupting 1,716 images. A later `git commit -am` staged them (814988e0) and they reached origin/final-lab. Restore commit a7817653 (`git checkout 814988e0^ --pathspec-from-file=…`, verified 0-byte diff). Rules:
  - filter to `.ts .tsx .js .cjs .json .md`;
  - never `commit -a` in a worktree after a tree-wide rewrite;
  - check `git show --stat HEAD` before every push;
  - after normalising for a test run, `git -c core.autocrlf=false checkout -- .` before committing.
- **Never change shared git config.** `core.autocrlf` is shared with the owner's main checkout across all worktrees; use `-c` flags. Never `rm .git` in a worktree; it is the link file (`gitdir: …/.git/worktrees/<name>`).
- **A CRLF checkout fails source-regex tests.** It produced 2–24 false test failures. Normalise text first, then run the suite.
- **Fingerprint byte-matching for Pixel OTAs.** `ape-build-snap` hashes differently from the build because of line endings in `.gitignore` and `modules/ape-*/android`. Copy those bytes from the main tree, confirm `eb43669e`, publish, then restore. Corrupted or changed assets also move the fingerprint. "No new assets found" on publish is a free check that images didn't change.
- **Mixing big: one full suite per batch.** The lead ran the 7-minute suite after every merge, and agents ran it several times each. Now agents run targeted tests while working and the full suite once; the lead batches branches into one merge and one run. Fast-forward to an agent's branch when it already contains final-lab and passed the full suite there.
- **Builders on one registry conflict in the same five files** (registry, lessons, lessonArt, micTypes, SOURCES_SHARED). Contiguous per-group blocks plus "keep both" resolution works; send code conflicts back to the builder that wrote the code.
- **Touch gestures can't be proven in the web preview.** The pane is mouse only. Finger-follow, press-hold, swipe and landscape need the Pixel. Say so instead of claiming it.
- **The app locks phones to portrait at boot**, so any full screen that should turn must lift the lock while open (imperative + route option) and restore it on close (StageFullScreen fix).
- **A ScrollView steals taps.** A few pixels of finger movement cancel a child Pressable. Detect a still tap at the list level and dedupe with the press (Mixing Guides).
- **Read figure geometry, not just pictures.** The F04 "mirrored legs + groin arm" came from a side figure with no hips and an unclamped arm chain. The anatomy ratchet now checks orientation, shoulder roots, reach, elbow direction and a groin box.
- **Comp B has no app or DB access.** Hand audits over as files: app strings exported by script (100k unique strings), DB text via a Comp A export.

## 2026-10-10 — art pass, owner browser review, Comp C audits

- **A shared layout rule change needs a regression sweep across every scene.** Making mic hardware an obstacle for labels (labelLayout) first dropped 193 labels that had nothing to do with hardware; C11 top went from 8 names to 0. Diff the label count per lesson × view × size against the previous commit before accepting any change to a shared layout rule.
- **Swapping art can move its anchor.** Drawing the owner's head PNG in place of the vector put the lips 9.6 head units in front of the mouth anchor, so every mic, breath line and gap line placed "at the mouth" started inside the face. When art is replaced, re-derive its anchors from the new art (the alpha channel), not from the old canon.
- **Quiz option order is seeded by the option TEXT.** A one-word wording fix moved the correct answer's slot and broke the Lab 4 slot-balance ratchet. After copy edits to quiz options, run mikingItemBalance and mikingLab4Review; a wording that keeps the meaning can restore the balance.
- **Agents sharing one worktree.** Edit-tool-only edits let several agents work at once. One agent briefly restored committed files to take "before" shots, which is risky with others editing; have agents take before shots FIRST. Commit selectively (exclude files an agent still owns), and run the full suite once all agents are done.
- **Images that arrive half-copied.** The Comp C folder stopped at item 42 and that file was truncated. Validate every image with `Image.open(p).load()` before building a picker or installing, and report what's missing against the sender's index.
- **Topic tiles are served from Supabase Storage (`topic-tiles`), not bundled.** Replacing `assets/topic-images-webp` changes nothing for users until `scripts/upload-topic-tiles.mjs` runs. That upload is live for every version at once, so treat it as a publish.
- **A production OTA reaches store reviewers.** Both store builds listen on `production`. Hold production publishes during review (D74); the preview channel is safe.
- **The built-in browser pane can't open file:// pages.** Check generated HTML with headless Chrome (`--headless=new --screenshot`, own `--user-data-dir`) instead.
- **A push to the website branch counts as a production deploy to the permission classifier.** The owner ran it; hand over the one exact command when blocked.

## 2026-10-14 — lab slider pass, live on the Android emulator

- **A worklet's default parameter is not captured.** `function deltaTms(d, c = C20) { 'worklet'; … }` threw "Property 'C20' doesn't exist" on the UI thread. It crashed the Miking two-mic pages, a bug since 10-04 that is probably in the build under review. The same mistake in laneEdgeGuard crashed every rack lane on first touch after the move to Gesture Handler. Resolve defaults in the body; the ratchet scans all of `src` (D76).
- **JS write → JS read of a SharedValue returns the OLD value in the same tick.** Miking's commit read `poseA.value` straight after `preview` wrote it, so taps and flicks were saved where the mic had been. Keep a JS mirror. A subagent audit found the same pattern in the Harmonograph timing.
- **Fast Refresh can leave a stale gesture worklet.** After hot-editing ParamLane, a fader can look "broken" (flick ignored, debug logs silent). Force-stop the dev client and reopen it with the deep link before judging. Two false leads today came from this.
- **The emulator finds what tests can't.** Source-regex and unit tests passed 10,4xx/10,4xx while the live check found:
  - a UI-thread crash on first touch;
  - taps saved at the wrong place;
  - an empty chooser tray on a 640 dp window;
  - a clipped readout;
  - an estimate drawn at the wrong level.
  Drive every changed control on the emulator before calling it done.
- **Emulator harness** (`C:Usersprofe	oolsemutestd`):
  - `ft2.sh`: held drag + taps + edges + flick + double-tap.
  - `mont.py`: montage.
  - `go.sh`: open a lab by its exact title.
  - `find.sh`: scroll to text and tap.
  - `tapn.sh`: tap the Nth match.
  - `keepoff.sh`: decline the sound warning only if it is showing.
  - `reload.sh`: full reload.
  - `shot.sh`.
  - `uiautomator dump` hangs on constantly animating pages (Amp), so use screenshots there.
  - The AVD needs `hw.keyboard = yes` for the owner to type; after a restart, re-run the three-button overlay, `wm size 1080x1920` and `adb reverse tcp:8081`.
- **Parallel agents on one worktree work when each owns disjoint folders.** Five opus-high agents carried out 19 HOLD items at once. One item sat in a folder nobody owned (Mastering GAP), so it was reported and done by the lead. Give each agent explicit folder boundaries and a "STOP and report" rule for shared files.

## 2026-10-15/16 — grading waves, fix waves, approval-day prep

- **Switching branches in ape-build-snap broke the OTA fingerprint.** core.autocrlf rewrote `.gitignore` with CRLF, and `.gitignore` is a fingerprint input: Android went b975a5d1 → 6a85bd75 and the OTA would have missed build 20.
  - Find the cause with `eas fingerprint:compare --build-id <build>`.
  - Fix it by converting the LF-in-git / CRLF-on-disk files back to LF.
  - Demos go in a separate worktree. Check both fingerprints before every OTA.
- **"M" in git status with an empty `git diff --stat`** is stat-only (line-ending warnings). `git update-index --refresh` confirms it; nothing needs committing.
- **Many helpers on one worktree:**
  - One helper's `git add` swept another's staged files into its commit, and a sync-channel stub was filled under the wrong sha.
  - Commit only named paths, never `-a` or `.`, and fill handoff stubs by sha.
  - Stop helpers as they finish so the load drops.
  - Under heavy load Bash fork fails; switch to PowerShell or the Grep/Edit tools.
- **Graders vs owner art:** a grading helper "fixed" the owner's floating ear into a large white head, and the owner rejected it. Owner-designed art goes on an override list in every fix brief (D79).
- **Reaching a screen with no deep link in the web preview:**
  - The fastest way is a temporary `(globalThis as any).__nav = navigationRef;` line at the end of `src/navigation/navigationRef.ts`, then `__nav.navigate('<Route>')`.
  - NEVER commit it, and say when it is in place.
  - Removing it reloads the page, so the screen disappears. Leave it in while the owner is looking, and remove it (with `git checkout`) when they say they are done.
- **Component PNGs for the owner's promo work:**
  - Playwright `newContext({ deviceScaleFactor: 4 })` plus `locator.screenshot`.
  - For a clear background, set every element outside the target to `background: transparent` and pass `omitBackground: true`.
  - A fresh browser context starts at the app's first screen; navigate to the static screen before capturing.
  - The button labels are CSS uppercase, so match the text case-insensitively and use `:visible`, because hidden stack screens share text.
- **The hub-card 4-line clamp** cut off 38 of the 50 Mixing Guide lines even before the glosses. Measure clamps with `scrollHeight > clientHeight` on `-webkit-line-clamp` elements.
- **Comp C returns** come back unnamed. Matching them against the concept lines in IMAGE_SPECS.md (`grep "^\*\*Concept"`) identified every one in minutes. Each slot holds ONE image, so ask the owner A or B before installing.

## 2026-10-17/18 — image rounds

- **Comp C kept working without the spec** ("IMAGE_SPECS.md inaccessible") and guessed concepts from slot titles, so 31 of 33 slots failed review. Anything sent to Comp C must carry the spec text INLINE (`Downloads/2026-10-18_COMP_C_ROUND4_SEND_BACK.md` does). After that, round 5's second pass fixed most of the named defects.
- **Parallel spec reviewers** (4 agents × 8 slots, read-only, full-size Read of each PNG plus Grep of the spec section) reviewed 66 images in about 2.5 minutes. Their concrete defect lists (wrong sign arrowhead, cable count, GR meter direction) are what make send-backs useful.
- **Image generators cannot edit only the background.** They re-invent the subject (the owner tried; the cutaway came back hallucinated). Use `scripts/images/darken_background.py` locally. A plain flood with a single threshold bites into low-contrast rims, and a global closing adds grey halos in concave areas. Do a contrast-boosted flood plus closing ONLY in the rim band and an exact flood elsewhere.
- **Program squares** are not bundled in their own folder. They live beside the certificate squares as `assets/Certificate_Squares/prog-*.webp`, and the upload script takes both.
- **Python on this machine has PIL but no numpy.** `python -I` drops the user site-packages, so PIL disappears with it. Run scripts that only read local files without `-I`, from the scratchpad.
## 2026-10-15 (launch prep, Comp A)
- **Verify before you instruct (owner rule 0, PROTOCOL_CHECK).** A told the owner to replace `STORE_NOTIFY_SLUG` with a new value before checking that Apple and Google already pointed at the old one. That broke Apple's notification path until it was restored. Read the live value, find every dependent, then instruct.
- **Search/summary tools truncate strings.** The browser `find` tool reported the slug as 26 characters; the full page text showed 43. Copy identifiers only from full page text (`get_page_text` / `innerText`), never from a summary.
- **Test a secret-gated URL with the request the caller actually sends.** `store-notifications` answers 404 to every GET, so a GET proved nothing. A harmless `POST {}` separates right code (200) from wrong code (404).
- **Re-read the live function before trusting a brief.** ccode's #14 assumed `account_standing_mine` showed expired suspensions; the live body already filtered them, which shrank the fix to `report_queue_list` only.
- **A brief's UI wording must match the build under review.** Proposed App Review notes named menus ("Learning Labs", "My Enrollments Dashboard") that do not exist as labels in code; unverified claims were cut before saving.
- **The approval gate is the email provider, not the auth setting.** Supabase's email rate limit was raised to 1000/h, but Resend Free capped sends at 100/day; Resend moved to Pro.

## 2026-10-28/29 — enrollment merge, audio notice, spelling sweep, tile art

- **A `tail` of a test log hides failures.** Two gate runs were judged by their last 2–3 lines; 5 of 7 failures sat above them, unread. The gate refused correctly every time, but the report was wrong. Fixed by machine: the gate's LAST line now carries the failure count (`scripts/suite-gate.mjs`). Rule 27.
- **"Is this text used anywhere else?" must include `docs/`.** The spelling sweep changed two strings in `src/data/labRequirements.ts`; `docs/APE_LAB_CERT_REQUIREMENTS_SEED_2026_10_13.sql` is GENERATED from it for the server, so app and server would have disagreed. The seed test caught it; the file was put back. Search corpus for any "old text elsewhere" check: src, test, web, supabase, scripts, assets AND docs. Rule 28.
- **Tests pin wording by regex, not only by exact string.** A sweep that updates exact-string pins still breaks `/centre/i`-style asserts; and a pinned fragment can start mid-word ("…our key" from "Colour key"). Update a pin only where the app now holds the new text and no longer the old.
- **Never blind-replace a word that is also a code value.** `'centre'` is a position key in ~66 places (`spot === 'centre'`), and ids like `wur.centre` are keys. The sweep changed only quoted text with spaces plus JSX text, then one-word DISPLAY labels after three checks each (display field by context; every comparison of the exact value found and changed with it; no test pins it).
- **The app-start graph has a 260-module cap (`test/perfStartTrim_20261004`).** Importing a new module from `App.tsx` or a start-graph module (`AudioOutputGate`) breaks it. Load late with `runSoon(() => require(...))`, or put a small hook slot in a module already in the graph (`audioOutputStore.setBeforeSoundStart`).
- **One choke point beats forty call sites.** The "We're updating our audio" notice had ~40 sound-start sites; two shared gates cover them all: `startFenced` and the shared output gate `requestAudioOutput()` that every unfenced player already awaits.
- **House ratchets for every new module:** an exported `reset*` must reach the account wipe (self-register with `registerLocalStoreReset`); every `setTimeout` must be clearable. Both caught the first version of `audioReplacement.ts`.
- **Plain node tests cannot load images.** Image `require()` maps live in their own module (`labTileArt.ts`), never in `labCatalog.ts`, which tests import.
- **Preview servers:** from this session, `expo-dev` started `ape-studio` (wrong code) on 8081, the phone's Metro port. Use `workbench-web-8142`. Rule 30.
- **A press-and-hold control (the 5-second "enable audio output") cannot be driven by synthetic web events** (RN's responder ignores them). Do not work around a safety control to reach a screen; prove the logic in tests and say what was not seen.
- **Delivered art is pre-screened against the image rules before it goes in:** one lab image (#37 Phase) had big readable words; the owner supplied a replacement. Duplicate deliveries are checked by md5, not by name.

## 2026-10-29/30 — My Progress LABS tile

- **`preview_start {name}` reads the launch.json of the session's CURRENT folder.** Started from `C:\Users\profe`, `expo-dev` resolved to the HOME config (ape-studio on 8081, the phone's port), twice. Rule 30 holds: use `workbench-web-8142`; stop at once anything that lands on 8081.
- **The lab-credit store (`labCompletion`) cannot load under plain node** (React, AsyncStorage, supabase). Keep the testable part pure in its own file (`creditLabs.ts`) and test that; the hook file only wires the store.
- **`cat > file` with no heredoc waits on stdin forever.** A stray one in a compound command hung the shell to the 2-minute timeout. Feed `< /dev/null` to node probes run from the shell.
- **One-line labels go through `fitValue`, never `numberOfLines={1}`** (RATCHET B in `test/patternP14_20261002`, allowlist 0). The gate caught three on the new tiles; names that can be long wrap to 2 lines instead.
- **A screen redesign breaks the old screen's source-pin tests on purpose** (`progressShareCard_20261026` pinned the old order; `ipadPass_20261007` needs `<TabletGrid` in every menu). Update them to the owner's new ruling and cite it; `TabletGrid` is a Fragment on phones, so wrapping a phone layout in it costs nothing.
- **Python heredocs on this machine read stdin as cp1252:** an em dash in a search string never matches the UTF-8 file. Use `PYTHONUTF8=1`, anchor on ASCII-only text, or use the Edit tool.

## 2026-10-30 — launch line, D31/D32/D33

- **Read the live grants before writing a server brief.** D32 looked like a Comp A job (an RPC to read lab progress). A read-only check showed `student_lab_progress` already allows its owner to SELECT, `labs` is readable, and the foreign key lets one PostgREST read return `labs(key)`. So it was an app-only change, with no brief and no wait.
- **An owner's choices on a Comp A artifact page can be read directly** with ArtifactData (`list` on its `decisions` collection, `out_dir` to files). Count them before reporting "done"; the store also records who set each one (`by`).
- **Image installs: prove ONE, look at it, then do the rest; then hand over a contact sheet** (Downloads/<date>_..._INSTALLED_N.png). Upload scripts send the whole folder, so new files (6 prog squares never in the repo) ride A3b automatically; re-run the md5 comparison right before uploading.
- **The commit hook adds a handoff stub on every commit.** Fill it at once and commit the fill through the gate; an unfilled stub fails nothing, but the nightly run reports it.


## 2026-10-31/11-01 — lab screen guides, D41 behaviour-bug fixes

- **Fixer + independent checker per group works; cap the agent count.** For D41(f), 8 fixers ran in parallel, grouped so no two touched the same files, and each was followed by its own "prove it wrong" checker. 16 agents for 18 bugs. The checkers caught one real regression and several stale guide lines that no test pinned. By contrast, the 10-31 audit gave 2 verifiers to every claim with no cap, hit the 1,000-agent limit and used about 111M tokens. Cap the verifiers, and give each checker the file list plus the bug file, not the fixer's conclusion.
- **A loudness fix must keep every trial at the same level.** Capping a defect clip's PEAK by scaling the whole mix made level 3–4 Click trials 15–20 dB quieter than the rest, so "the quiet one" gave the answer away. Cap the defect inside the mix (`addUnder`) and keep the bed at its RMS target. The test must check RMS across many seeds and all answer types, not one seed.
- **Engine params persist across labs.** `EffectChain::reset()` only disables nodes. So when the Gate lab writes a 1 ms attack, it changes Signal Chain's gate until restart. Every lab that relies on a param must write it on arm (Signal Chain DEFAULTS now writes gate attack).
- **Native engine fixes cannot ride an OTA.** Anything under `modules/` changes the runtime fingerprint. The Stereo MONO CHECK fold order (Effects.hpp) went to the native build queue (must-do E5), not into the JS fix pass. Tell fixers this up front.
- **Changing a shared shell behaviour leaves guide copy stale in labs the fixer never opened.** CHECK answers now survive a tab switch, but Chorus, Flanger and Phaser guides still said they "start fresh". A grep ratchet across every `*ScreenGuides.ts` now fails on that wording (test/labShellCheckEndGuideReset_d41_20261101). Write the ratchet with the behaviour change.
- **A "same kind" match is not a "same meaning" match (calculators).** `chainFits` matched only the quantity kind, so a voltage drop was offered as a supply voltage. Inputs and answers now carry `meaning` tags. Where both sides are tagged they must match; untagged values match only for kinds where kind alone is safe. After tightening a match rule, have a checker enumerate the right links that were lost: two were (a latency feeding comb or phase).
- **Agent-edited files flip between LF and CRLF.** Several fixers left LF files in this CRLF checkout. Git normalises on commit (`text=auto`), so compare `git diff --stat` with `--ignore-cr-at-eol --stat` before staging, and stage from the `--ignore-cr-at-eol --name-only` list plus untracked files, never `-a`.
- **The `sliderMiking` "far tap never blocks the JS thread" test flakes under full-suite load** (it failed once in 2 gate runs on 10-31 and once on 11-01, and passed 3/3 alone every time). Rerun it alone, then rerun the gate; never commit on a red gate.

## 2026-11-03 — Topic Foundations pilot

- **`glossary_study_v` is a paywalled view, not the glossary.** It returns plain_english (and full definitions) only for a signed-in member or the free topics (gs 3060, 3970). A read-only MCP query has no member, so members-only topics look EMPTY. Writers reported "no plain English" for three topics and it reached the owner as a data gap; the base tables (`glossary` + `glossary_topics`) showed every term filled. Content checks read the base tables; agent claims about live data get my own query before they reach the owner.
- **Product and company names in the glossary are intentional** (the flashcards teach them); generic surfaces such as Topic Foundations leave them out. Do not report them as defects.
- **A lesson that defines a glossary term must agree with that term's plain_english.** An accuracy check alone passed three lessons that used a different meaning (Pickup loading, Spectral pumping, Compression-induced distortion); a consistency check against the glossary caught them.
- **A mechanical style check must exempt the topic's own vocabulary.** The Foundations script failed every abbreviation and banned style word, so fixers deleted real glossary terms (the MIDI lesson never said "MIDI"; "DJ", "RF", "warm", "harsh", "LLC" went too). Rule now: an abbreviation is fine once spelled out, and any word that is the topic's own glossary term or title is allowed. Read every fixer's "not applied" notes after a large run: that is where a too-strict rule shows up.
- **Writers fill the word limit; fixes then push over it.** Aim the writer below the cap (420–460 of 400–480) so the checks' fixes have room.

## 2026-11-13/14 — Stage Plot shapes, boxes and symbols (three rounds), engineer audio

- **HELD needs a real blocker, never scope** (PROTOCOL rule 32). Round 1 held eight items "to keep the scope small"; the owner asked why, then had them all built, then the next leftovers too: three extra rounds and gates. Briefs now say "HELD in your report needs a real reason, not scope", and never "if simple" for something the owner asked for.
- **Look at the pictures yourself before reporting.** Builders and their reviewers passed the shaped-stage PDFs; the lead found 88 label overlaps on the thrust page. Cause: names were placed for one drawing size and the PDF then drew the shaped stage up to 31% smaller. Fix: place for the smallest renderer size and measure at the PDF's real glyph widths.
- **Three builders at once on one lab works** with: named file ownership per builder; small Edit calls only in the shared model and packet files; "note foreign test failures and move on"; optional fields only (the schema stayed 2 for all three rounds); and an isolated byte proof (snapshot, then only your changes, then compare every example PDF). See memory reference_parallel_builders_shared_files.
- **A builder that left items "for another builder's file" can be resumed** with SendMessage once that builder is done (round 3b). That is cheaper than a new agent.
- **New tests that read source must normalise CRLF** (`ratchetCrlfReads_20261022`). A fixer's `readFileSync(..., 'utf8')` without `.replace(/\r\n/g, '\n')` failed the gate. Writing that replace through Python inside bash (both `python -c` and a quoted heredoc with a non-raw string) turned the backslash escapes into real line breaks: use the Edit tool for any text with regex escapes.
- **Picture converters lie about dashes.** The scratch svg-to-png converter ignores `stroke-dasharray`, so a reviewer saw "solid risers" that the HTML sheet and PDF draw dashed. Check the emitting code before filing it.
- **Real dimensions come from the maker.** The Leslie 122/147 cabinet is 29¼ × 20⅝ in (Hammond's own specification page); a remembered 0.83 × 0.55 m was wrong. Wenger's 12–16 singers per riser unit means 12 shoulder to shoulder and 16 shoulders overlapping, with a floor row included.
- **Engineer-facing briefs are one plain page** (memory feedback_engineer_briefs_simple). Measuring and loudness matching happen in-house (scratchpad wavtools). A stereo piano folded L+R lost 5.5 dB to comb filtering (correlation 0.14), so its mono copy uses one channel.


## 2026-11-14 — Room Design Suggested Setups, the first Pixel dev-build test, two production OTAs

- **A search that scores against a warning threshold must win by a margin.** The Suggested Setups search first "cleared" a length-mode null by moving the seat from 13% to 22% of the mode's pressure (the Review page's line is 20%). Score at 30%/70% and display the Review page's 20%/80% words; make the goal's CORE (bass: first mode, dips, peaks) beat the current layout, and let a softer criterion (the front-wall distance) only rank.
- **Independent audio + learner reviews pay for themselves.** The audio review caught threshold-gaming, an overstated "directivity tames it" claim (also in the older Review tip, fixed in 3b7d9431), rear-port clearance and false-precision notches ("≈ 101.9 Hz"); the learner review caught missing drawing keys, left/right without a facing direction, "saved" for a kept slot and a card with no better lines.
- **Bug-test by doing, not by watching.** The preview run found an empty card after TRY (a win only the search margin could see), Explore's EARLY count contradicting the setup's "strong early" count, and a what's-left row giving the wrong way to complete the module. Chain TRY in a unit test across rooms so no card can be empty.
- **Test the OTA branch inside the real app before publishing.** A local side-by-side dev build ("APE Test", applicationId `.devtest`) loaded the branch from Metro 8081 by cable: Game Audio sound was heard by the owner in the app web view, Stage Plot drag / SHARE PDF / PRINT worked. Nothing published, no password (dev tier switch). Recipe: memory reference_pixel_devbuild_test.
- **react-native-web's `isScreenReaderEnabled()` always resolves true.** A screen-reader branch must exclude web, or the web preview always takes it (the Sound Safety buttons showed at once).
- **Git Bash rewrites `/sdcard/...`** in adb arguments: `export MSYS_NO_PATHCONV=1`.
- **Handoff `needs:` lines must cite a must-do row** (the gate test caught one): tag them `[MD:…]` when written.
- **One account change on prod was rehearsed first** in a transaction that raised its own exception (`DRY_RUN_OK …`), so the rollback proved the statement without changing data; then backup, apply, verify. Comp A then revoked the default client grants on the backup table: a `create table … (like …)` in `public` inherits anon/authenticated TRUNCATE/REFERENCES/TRIGGER, which RLS does not block.

## 2026-11-20 — Circle menu replaces the tab bar (OTAs 5–8), Glossary hint, quick-nav research

- **Mock it in the browser first, then build on a branch.** The owner chose the design through ~25 quick changes on a 390 px HTML mockup (served on a local port, since a `file://` page in the pane cannot load web images). Only after that did an Opus-high builder port it into a git worktree branch (`circle-menu`), tested in the APE Test app on the Pixel. The mockup's numbers (button 50 pt, 18 pt inset, clock order, colours, SVG icons) became the build's spec.
- **Turn icon text into outlines from the app's own font.** "dB" and "EQ" inside the SVG icons are paths cut from `Oswald_700Bold.ttf` with fontTools (`SVGPathPen` + `TransformPen`), never `<text>`. That way iPhone and Android draw identical letters and no font lookup runs inside react-native-svg.
- **The APE Test dev app shows NO store prices.** Its package `.devtest` has no products in Play Console, and Play answers `productStatusAndroid: not-found` for all three SKUs. That is expected, not a bug; check prices in the real Play app.
- **Scripted adb taps can land in another app.** While a builder screenshotted, APE Test went to the background and its taps hit Chrome (a Google password confirm page, then Safety Check). Nothing was typed. Before any scripted tap, check the foreground app (`dumpsys activity activities | grep mResumedActivity`), and stop driving the phone when the owner is using it.
- **`tsc` can run out of memory on this repo** (exit 134 under the default heap). Run it with `NODE_OPTIONS=--max-old-space-size=8192`; a crash is not a pass.
- **A merge of a reviewed branch is a fast-forward when nothing else landed.** Then the gate result on the branch commit covers the merged tree, so there's no second full run. A real merge (OTA 5, a GlossaryScreen conflict) needed the full gate again.
- **OTA recipe that worked four times in one evening:** commit + push → `node scripts/fingerprint-eol-sync.mjs` (0 synced / 0 real diffs) → `eas-cli fingerprint:compare` against Android build 23 and iOS build 39 (both MATCH) → `eas update --branch production --environment production --platform android`, then `npx sentry-expo-upload-sourcemaps dist`, then the same for ios → Pixel: force-stop and relaunch the Play app and find the new update group id in `adb logcat`. See memory `reference_ota_publish_recipe`.
- **The Downloads auto-deliver hook overwrote a hand-built HTML page** with a plain text copy, because a same-named `.md` was written next to it. The hook now leaves an `.html` alone unless it made that page itself (an `<!-- auto_deliver -->` marker, or its own stylesheet).
- **Background subagents get one hand-back.** Later answers must come by SendMessage; ask them to "reply with SendMessage" or their follow-ups are lost.

## 2026-11-22: OTAs 14–15, founder page, one 1.0.1 build, tube double-tap

- **A real finger tap MOVES.** TubeCardScreen's PanResponder put the gesture in 'swipe' mode on ANY move event. The swipe branch of Release returns before the double-tap check, so zoom-in never fired on a phone. A mouse click has no move, so the browser preview looked fine. Rule: below a touch slop (~4 px), Move must return early and leave the gesture a tap. Time a double tap release-to-release generously (420 ms): the second press's own duration eats the window. Browser checks cannot prove touch gestures; say so.
- **Android drops touches outside a parent's bounds.** The circle-menu labels sat outside the circle's box and could not be tapped. Wrap them in a hit-area View big enough to hold the labels (CircleMenuPanel hitArea).
- **"Authorize the build" can mean the OTA.** The owner said "I authorize the android build" and meant the update. Always confirm build vs OTA before acting (BUILD RULE).
- **Website deploy = push to audio-tools-engine.** Copy ONLY the approved files into a worktree from origin. The workbench web/ carries other unpublished pages. Read back live with a background until-loop.
- **The must-do ratchet reads "GO" as open work.** "DONE … (owner GO …)" failed mustDoStatusHonest; write "on the owner's word".
- **Fingerprint runtimes make OTAs safe during a store review** when the build in review has a different native fingerprint. Server-side content (bucket tiles, database text) still reaches every version, including the one in review.

## 2026-11-26: cast sweep, figure rulings, calculator and glossary fixes, OTA 16 contents check

- **A builder's own tests can miss a lesson-wide validator.** Raising the acoustic guitar and re-aiming its mic passed every file the builder ran, then the full gate failed in test/mikingRestructure.test.ts: the mic stand stood on the player's floor wedge. Whenever a mic, a seat or an instrument's measured point moves, the builder runs mikingRestructure too.
- **Ensemble lessons draw every stand from one boom rule.** A single mic's stand cannot be moved alone; the choices are the lesson's boom length (`mountRule`) or the gear it hits. Say so to the owner and give both.
- **A true-size instrument exposes points that were set for a stretched one.** The acoustic guitar's body was drawn with its width 54° off its length and a neck 20% too long; once it was drawn true, the "12th fret" mic aim sat at the 7th fret and the guitar hung through the thigh. Check the measured points against the real instrument whenever a drawing is corrected.
- **A one-time refresh mark only covers what the server holds when the phone first runs it.** The glossary's `CORPUS_CONTENT_REV` forces one re-download; a later alias-only change needs the term count to move or the mark raised again in another update. Order server merges BEFORE the update that carries the mark.
- **The OTA "running list" is not one file.** It is the must-do rows marked "rides OTA n" plus the handoff-log entries. Build the contents list from both, then check it against the commits; never from the commits alone.
- **"Ship all on" answered a question about switches, not the publish word.** A button answer is the answer to the question on the button; the BUILD RULE still needs the owner's own words to publish.
- **The browser pane drops its tabs often.** Before a batch, list the tabs; make new ones when the old ids are gone; reload a blank tab while it is in front. A reload during a full gate can take a minute.

## 2026-11-28: 1.0.1 test builds, iPhone Bluetooth, store builds and submission, Privacy 3.5

- **`.playAndRecord` never reaches Bluetooth headphones without `.allowBluetoothA2DP`.** Every iPhone build up to 39 kept the lab engine on the speaker. Test lab audio on headphones on BOTH platforms before any store build.
- **A new iOS capability (Declared Age Range) needs new provisioning profiles.** A non-interactive build fails signing; run one interactive `eas build` in the owner's terminal tab so the owner signs in to Apple and EAS makes the profile. The same goes for the ad-hoc (preview) profile.
- **`eas submit` for iOS needs `ascAppId` when non-interactive.** Put it in eas.json (6813607582) before the next build.
- **No Google service-account key on EAS means Android goes up by hand.** Save the AAB to Downloads, dated.
- **A test APK will not install over the Play copy** (different signing key). Uninstall the Play copy first, with the owner's OK.
- **"It sounds mono" can be the settings, not the code.** Ping-pong at 500 ms on a 120 BPM click puts both sides on the beat. Check the numbers before touching the engine.
- **A text change can trip a pin elsewhere.** Hint wording was pinned in two tests and a native option in a third; the full gate found all three.
- **EAS build logs are brotli-compressed.** Read them with node `zlib.brotliDecompressSync`.

## 2026-11-02 (Comp A: forum server, add-on 1, email tags)
- **A file on HOLD is still a delivered file.** A40 sat in DO_NOT_RUN_NOW on disk but was never sent as an in-chat card, and the owner had to ask for it. Every file in a package goes out as a card AND on disk, with the hold condition written next to it.
- **A step gated on a website change is checked against production, not the repo.** Before A40 ran, Comp A confirmed both that the fix commit (719a1bcb) was on the branch and that Vercel's current production deploy (9fcb467c, READY) carried it.
- **Two-file edge deploys are typed from the read files, so verify versions first.** Before replacing a live function, compare its live version number with the version the BEFORE file was read from (v16/v17/v1 here). An unchanged version means unchanged code, so the BEFORE file is a true rollback.
- **mailto cannot carry headers.** Feedback-email tags must live in the subject (`[APE-<CODE>] … (ref APE-XXXXXX)`) plus one body line (`APE-DATA v1 | …`). Gmail filters match only subject and body text, never custom headers such as X-APE-Category.
- **A SQL-editor paste on Windows turns LF into CRLF inside dollar-quoted text** (2026-11-04, the Topic Foundations load: all 171 md5s were off). After any paste-loaded text, compare md5 against the manifest, and normalize with replace(text, chr(13)||chr(10), chr(10)) when only line endings differ.

## 2026-12-25: OTA 23 preparation on the Pixel (phone text size, crash, practice copies)

- **On Android `minimumFontScale` does nothing** (the floor is 4 dp), and `maxFontSizeMultiplier` still lets lineHeight grow. Words on a drawing or in a KEY need `allowFontScaling={false}`; only that holds the size and the line height.
- **A `fitValue` text in a box shorter than its line height shrinks to about 4 dp even at normal text size.** Make the box at least the line height (Grounding Lesson 3 strip ratings).
- **Check large phone text by looking at the drawings, not only the paragraphs.** The first pass called Safety fine; its drawings had overlapping words. Changing `font_scale` resets the test membership in APE Test.
- **Screen-reader focus goes by the instance, never by a view number**, or RN 0.86 crashes natively on Android (15f54fbe and the crash fix before it).
- **Never run the phone server and the full gate at the same time.** Too many open files: the server dies and adb hangs. Pause one.
- **APE Test does not hot-reload.** Reopen it after an edit, or you are looking at old code.
- **The three OTA copies have different code.** 1.0.0 is the branch commit itself; 1.0.1 is a merge with its own code. Refresh both, compare all four fingerprints and run the gate on both after every commit that rides the update.
- **A rule saved only in ape-studio is not on GitHub.** Rules 35 to 41 sat as an uncommitted edit on the behind branch, final-lab. Add a new rule to ape-workbench in the same sitting.
- **"mains" in this app means the main loudspeakers.** An American-English sweep reads the sentence before flagging it.

## 2026-12-30: the owner's first sound pass of the Compression guide (D1)

- **A step that needs an exact slider value must help the finger reach it.** THRESH let go at -39 left step 2 unfinishable and nothing said why. A slider let go within 5 % of its travel now lands on the value the card asks for (`src/features/lab/walkthrough/sliderLanding.ts`). A new lab's slider setter must supply `pos`.
- **Whatever NEXT TASK names must work on that same screen.** The DONE card covered the SPEED row it told the student to open. Opening that row, or tapping its key when it was already open, now starts the next step.
- **Walk a guide with a finger's error, not only with exact values.** The earlier walks set the exact value, so neither fault showed.
