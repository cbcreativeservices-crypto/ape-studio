/**
 * S1 — single entry screen (user request 2026-07-22). One screen, three actions:
 *   • GUEST MODE (Free) — enter the app with no account (device-local, nothing
 *     saved).
 *   • CREATE ACCOUNT — email + password (+ optional organization/promo access
 *     code) → an individual account.
 *   • LOGIN — email + password for a returning user, with "Stay logged in" so
 *     the session is remembered and this screen is bypassed next time.
 *
 * The organization access code is optional and, alongside a promo code, is added
 * to the credentials above at CREATE ACCOUNT time. Backend is frozen, so the
 * server wiring for the code + real session persistence lands later; the mock
 * entitlement setter is __DEV__-guarded (release builds defer to the server).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { devBypass } from '../../config/devMode';
import { DEV_ENTITLEMENT_KEY } from '../../config/flags';
import { KeyboardAwareScrollView } from '../../features/keyboard/keyboardControllerSafe';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { BrandLogo } from '../../components/BrandLogo';
import { StudioButton } from '../../components/StudioButton';
import { TextField } from '../../components/TextField';
import { afterDialogCloses, confirmDialog, notify } from '../../lib/confirm';
import { navigationRef } from '../../navigation/navigationRef';
import { useBackWhileFocused } from '../../lib/useBackWhileFocused';
import { colors, fonts, spacing } from '../../theme/tokens';
import { POPUP_MAX_W } from '../../theme/readingColumn';
import { clearLocalAccountData, resetAllLocalStores } from '../../features/account/clearLocalAccountData';
import { claimGuestLaunchWipe, runAfterAccountSync } from '../../features/account/accountLocalSync';
import { restartGuestSession } from '../../features/lab/sessionCarry';
import { getDeviceId } from '../../features/account/deviceIdentity';
import { claimThisDevice, getActiveDeviceId } from '../../features/account/singleDevice';
import {
  EMAIL_RE,
  SIGN_OUT_STUCK_MESSAGE,
  SIGN_OUT_STUCK_WORDS,
  checkMyAccountRecord,
  passwordIssue,
  requestPasswordReset,
  signIn,
  signOutHalfCreatedAccount,
  signOutLocalRefusing,
  signOutThisDevice,
  updatePassword,
  verifyRecoveryOtp,
} from '../../features/auth/api';
import { ACCOUNT_SETUP_UNFINISHED_SIGN_IN, LOGIN_NOT_MATCHED, normalizeResetCode } from '../../features/auth/authErrorCopy';
import { supabase } from '../../lib/supabase';
import { consumeIntentionalSignOut, markIntentionalSignOut } from '../../features/auth/intentionalSignOut';
import { safeSessionResult } from '../../lib/getSessionSafe';
import { isRealAccount } from '../../features/commercial/realAccount';
import { COPY } from '../../lib/copy';
import { registerCommercialUser } from '../../features/commercial/commercialAuth';
import { REDEEM_GRANTED_NOT_REFRESHED, redeemAccessCode } from '../../features/commercial/accessCode';
import { useEntitlement } from '../../features/commercial/EntitlementProvider';
// Import kept alongside the disabled mount below so re-enabling is one line.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
import { AppWelcomeOverlay } from '../../features/intro/AppWelcomeOverlay';
import * as Crypto from 'expo-crypto';
import { suggestPassword } from '../../features/auth/suggestPassword';
import type { RootStackParamList } from '../../navigation/types';
import { consumePendingLink } from '../../navigation/pendingLink';
import { navigateToPath } from '../../navigation/linking';
import { safeGoBack } from '../../lib/safeGoBack';

type Props = NativeStackScreenProps<RootStackParamList, 'Auth'>;

// The reset-in-progress flag, loaded on first use: only password recovery
// needs it, and the app-start module graph is capped (test/perfStartTrim).
type ResetFlag = typeof import('../../features/auth/passwordResetPending');
const resetFlag = (): ResetFlag => require('../../features/auth/passwordResetPending') as ResetFlag;
const markPasswordResetPending = () => resetFlag().markPasswordResetPending();
const clearPasswordResetPending = () => resetFlag().clearPasswordResetPending();

// The guest's held paywall plan (owner H9/H-E, 2026-10-22), loaded on first
// use for the same reason: only a sign-in or Guest Mode needs it.
type PaywallReturn = typeof import('../../features/onboarding/landingReturn');
const paywallReturn = (): PaywallReturn => require('../../features/onboarding/landingReturn') as PaywallReturn;

/** Android BACK while a request is in flight: hold it (see the busy hook below). */
const swallowBack = () => true;

/** Web-preview auto-guest has run in this app load (see the effect below). */
let autoGuestDoneThisLoad = false;

export function AuthScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { setEntitlement, refreshEntitlement } = useEntitlement();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  /** The last CREATE ACCOUNT was refused for a breached/weak password — so
   *  no account exists yet (see the LOGIN message below). */
  const [signupRefused, setSignupRefused] = useState(false);
  /** A passphrase the app suggested, shown in full so it can be saved. */
  const [suggested, setSuggested] = useState<string | null>(null);
  const onSuggestPassword = () => {
    // Secure random source; the words and digits are drawn independently.
    const randomInt = (n: number) => {
      const b = Crypto.getRandomBytes(4);
      const v = ((b[0] << 24) | (b[1] << 16) | (b[2] << 8) | b[3]) >>> 0;
      return v % n;
    };
    const pw = suggestPassword(randomInt);
    setPassword(pw);
    setSuggested(pw);
    setError(null);
  };
  // Optional organization invitation / promo / access code (user request
  // 2026-07-22).
  const [accessCode, setAccessCode] = useState('');

  // Password recovery (in-app OTP, no deep link) — see features/auth/api.ts.
  const [mode, setMode] = useState<'main' | 'recovery'>('main');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  /** The email whose recovery code has ALREADY been verified (bug hunt
   *  2026-09-29). verifyOtp CONSUMES the code, so if updatePassword is then
   *  refused (a breached password), re-verifying the same code on the retry
   *  always failed and told the user "That code is incorrect or expired" —
   *  a loop they could not leave without requesting a new code. The recovery
   *  session from the first verify is still live, so skip straight to the
   *  update. Cleared whenever a new code is sent or recovery is cancelled. */
  const verifiedFor = useRef<string | null>(null);
  /** A verified recovery code has left a LIVE session on this device (toddler
   *  pass 2026-10-13). Kept apart from `verifiedFor`, which RESEND CODE clears
   *  (the new code must be verified again) — Cancel read that cleared ref as
   *  "nothing verified" and left the recovery session signed in behind the
   *  sign-in screen. Cleared only once the session is signed out or goes in. */
  const recoverySession = useRef(false);

  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  /**
   * One account action at a time (2026-09-30 bug pass). `busy` hides the
   * buttons only after a re-render, so a double tap on CREATE ACCOUNT ran two
   * signUp + register calls for the same email (the second fell into the
   * "already registered → sign in" path and raced the first), and LOGIN then
   * GUEST in the same frame signed in and wiped the device at once. A ref is
   * synchronous; the second tap is dropped.
   */
  const inFlight = useRef(false);
  /** Busy, unconditionally — for work a dialog starts after its action ended. */
  const hold = () => {
    inFlight.current = true;
    setBusy(true);
  };
  const begin = (): boolean => {
    if (inFlight.current) return false;
    hold();
    return true;
  };
  const end = () => {
    inFlight.current = false;
    setBusy(false);
  };

  /**
   * SPEAK THE RESULT ON iOS (2026-09-18).
   *
   * Every message on this screen is marked `accessibilityLiveRegion`, which
   * React Native implements on ANDROID ONLY — it maps to the android:
   * attribute of the same name and is a no-op on iOS. So a VoiceOver user who
   * typed a wrong password got silence: the text appeared on screen, focus
   * stayed in the field, and nothing was announced. Six surfaces, all of them
   * on the front door of the app.
   *
   * `announceForAccessibility` is the iOS equivalent. It is guarded to iOS
   * rather than run everywhere, because on Android the live region already
   * speaks and announcing again would say it twice.
   *
   * Errors are the ones that matter — an unspoken failure is indistinguishable
   * from a tap that did not register — but `info` carries "check your email to
   * confirm", which is just as useless unheard.
   */
  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    const message = error ?? info;
    if (!message) return;
    AccessibilityInfo.announceForAccessibility(message);
  }, [error, info]);

  /* A deep link the user followed BEFORE signing in is resumed here (owner SEO
   * brief §3: preserve the requested destination through login/registration).
   * The normal reset always runs first, so if the resume fails for any reason
   * the user still lands on a correct screen — never a blank or a dead end. */
  const resume = () => {
    // A GUEST WHO LEFT THE PAYWALL TO MAKE AN ACCOUNT goes back to it, with the
    // plan they chose still selected (owner H9 + H-E, 2026-10-22 — from every
    // paywall entry). It only pre-selects: the purchase waits for their own tap
    // on the buy button. A pending deep link is left in place — the Paywall
    // resumes it after the purchase (consumePendingLink in its welcome).
    // After a dialog (device takeover, "Account created"): the modal screen is
    // presented once that dialog has faded (pattern P5).
    const plan = paywallReturn().takePaywallReturn();
    if (plan) {
      afterDialogCloses(() => navigationRef.navigate('Paywall', { plan }))();
      return;
    }
    const path = consumePendingLink();
    if (path) navigateToPath(path);
  };
  const toHome = () => {
    navigation.reset({ index: 0, routes: [{ name: 'Main', params: { screen: 'Home' } }] });
    resume();
  };
  const toMain = () => {
    navigation.reset({ index: 0, routes: [{ name: 'Main' }] });
    resume();
  };

  /* SINGLE-DEVICE LOGIN (owner 2026-08-21): claim this device as the account's
   * active one, prompting first if another device already holds it. On confirm
   * we take over (the other device signs out on its next foreground); on cancel
   * we sign back out and stay. Fails open (un-migrated backend → just proceed). */
  const claimAndProceed = async (proceed: () => void) => {
    // A device id that could not be READ (getDeviceId rejects rather than mint
    // a new one over the stored id — wave 2, 2026-10-02) is unknown: no
    // takeover prompt and no claim under a guessed id; proceed, failing open.
    const [active, mine] = await Promise.all([getActiveDeviceId(), getDeviceId().catch(() => null)]);
    if (mine === null) {
      proceed();
      return;
    }
    if (active && active !== mine) {
      setBusy(false);
      // 2026-09-11: was Alert.alert, which is a literal NO-OP on react-native-web
      // — the takeover prompt never appeared, so a second-device login looked
      // like a dead Login button and the user could neither continue nor cancel.
      // The shim's onCancel is load-bearing here: cancelling must sign back out.
      confirmDialog(
        'Already signed in elsewhere',
        'This account is signed in on another device. Continue here and sign that device out?',
        'Continue',
        () => {
          // Held busy until it lands (bug pass 3) — the form is live again
          // behind this dialog, and a second LOGIN mid-claim started a second
          // sign-in and a second takeover prompt.
          hold();
          // [16] (2026-09-07): proceed even if the claim fails (fails open per
          // the comment above) rather than a silent no-op with no .catch.
          void claimThisDevice().then(proceed, proceed).finally(end);
        },
        {
          onCancel: () => {
            markIntentionalSignOut();
            // scope 'local' (2026-09-30 day pass): the default is GLOBAL, which
            // revoked the OTHER device's session too — the very device the
            // person just chose to keep signed in.
            // BOUNDED, AND SURE (night bug pass 2, 2026-10-01): signOutThisDevice
            // is that local sign-out with a time limit and a forced local
            // removal. A bare signOut() that stalled held the whole form on a
            // spinner forever, and one that failed offline KEPT the session —
            // Cancel left the person signed in behind the sign-in screen.
            void signOutThisDevice().finally(end);
            // BUSY UNTIL THAT SIGN-OUT LANDS (bug pass 3, 2026-09-30). LOGIN
            // tapped again straight after Cancel signed in while this was still
            // in flight, and its late removal then deleted the NEW session:
            // Continue on the second prompt went into the app signed out.
            // (Set after the call; the promise settles on a later tick.)
            hold();
          },
        },
      );
      return;
    }
    try {
      await claimThisDevice();
    } catch {
      /* fails open — proceed to the app regardless */
    }
    proceed();
  };

  /* GUEST MODE — free, no account, nothing saved. Signs out any lingering
   * session FIRST (owner bug 2026-08-06): the Dashboard keys its guest-safe
   * load path on the REAL session, so a stale broken session (e.g. an account
   * with no student record) following the guest into Main recreated the
   * load-error retry loop forever. */
  // `opts.auto` = the web preview's dev auto-guest (below). It is the only
  // caller that passes it; the button's press event never carries `auto`.
  const enterGuest = async (opts?: { auto?: boolean }) => {
    const auto = opts?.auto === true;
    if (!begin()) return;
    setError(null);
    // M4 (2026-09-07): the whole flow is guarded. Previously only signOut was
    // in a try; if any AsyncStorage/store reset below threw, setBusy(false) and
    // toHome() never ran — a permanent spinner on the primary no-account entry.
    try {
    // Guest entry signs out to establish the anon session — NOT a session loss.
    // Mark it so SessionExpiryGuard doesn't bounce the guest back to login.
    // (The Career Finder record is no longer kept across this wipe — owner
    // ruling 2026-10-04: "guest data is ALWAYS deleted, Career Finder
    // included". See GUEST_KEEP in clearLocalAccountData.)
    markIntentionalSignOut();
    // scope 'local' (bug pass 2, 2026-09-30): leaving THIS device for Guest
    // Mode must not revoke the account's other sessions (the website).
    // BOUNDED (night bug pass 2, 2026-10-01): a signOut that never answered
    // held Guest Mode — the app's primary no-account entry — on a spinner with
    // every button hidden. A stall is refused like an offline failure, but
    // WITHOUT the session check below: the stalled signOut still holds
    // supabase-js's session lock, so getSession() would queue behind it, time
    // out as "no session" and let Guest Mode in over a live account.
    // NOTHING LEFT IN FLIGHT (night bug pass 3, 2026-10-01): a stalled
    // signOut() refused here still ran its local half whenever it answered —
    // after LOGIN, that removed the account just signed into.
    // signOutLocalRefusing splits the server and local halves, so a refusal
    // changes nothing, then or later.
    const { error: outError } = await signOutLocalRefusing(10000);
    if (outError && /signOut timeout/.test(outError.message ?? '')) {
      consumeIntentionalSignOut(); // no SIGNED_OUT is coming for it
      setError('Couldn’t reach the Academy — check your connection and try again.');
      return;
    }
    /**
     * ⛔ OFFLINE, signOut() KEEPS THE SESSION (bug pass 2, 2026-09-30). The old
     * comment here said "local session is still cleared" — supabase-js returns
     * { error } and keeps it. Guest Mode then wiped the device and went in
     * with the ACCOUNT still signed in: no auth event, so the account's tier
     * stayed live under a "guest", and the next launch put them straight back
     * in the account. With no account session left (none, or a device key),
     * there is nothing to undo and Guest Mode proceeds as before.
     */
    if (outError) {
      // An UNKNOWN read (stall / rejection / offline refresh — the session is
      // still stored) is not "no account": never wipe while one may be stored
      // (safe-session sweep, 2026-10-03).
      const { result: { data: still }, timedOut } = await safeSessionResult(supabase.auth.getSession(), 'AuthScreen/guest');
      if (timedOut || isRealAccount(still.session)) {
        consumeIntentionalSignOut(); // no SIGNED_OUT is coming for it
        // A keychain that kept the stored sign-in is not a connection problem
        // (owner rulings 2026-12-02, account): say what really happened.
        setError(
          outError.message === SIGN_OUT_STUCK_MESSAGE
            ? SIGN_OUT_STUCK_WORDS
            : 'Couldn’t reach the Academy — check your connection and try again.',
        );
        return;
      }
    }
    // Guest Mode is a deliberate "fresh, no account" start (user bug 2026-08-12):
    // wipe the previous account's device-local data — the enrollment list, Home
    // cards, lab/tool state — so a no-account guest never INHERITS it (and so it
    // can't open a locked topic a prior account had enrolled). Unlike a plain
    // sign-out, entering Guest Mode is never a temporary detour back to the same
    // account, so clearing here can't lose a returning user's data.
    // TOTAL wipe (owner rulings 2026-10-04, replacing 2026-09-01/09-03): every
    // guest work key goes, Career Finder included; only the glossary and
    // calculator meters, the device id and the device-level onboarding/intro
    // "seen" flags stay (GUEST_KEEP in clearLocalAccountData). Since the
    // onboarding flags now stay, the amplitude-orientation flag is no longer
    // reset here (it was, B-154, only because this wipe removed its key).
    // QUEUED BEHIND THE SIGN-OUT'S OWN WIPE (night bug pass 3, 2026-10-01):
    // the SIGNED_OUT identity sync and this total wipe must not interleave.
    // And this launch's guest wipe is claimed here: one that answers late must
    // never run after the guest is in (accountLocalSync).
    claimGuestLaunchWipe();
    await runAfterAccountSync(async () => {
      await clearLocalAccountData({ total: true });
      // A fresh guest session: no lab work held before this start is ever
      // carried into an account signed into later (features/lab/sessionCarry).
      restartGuestSession();
      resetAllLocalStores();
      // Write the no-account marker so the next boot's sync sees the SAME
      // identity instead of null→'' and wiping again (QA night 2026-09-01).
      await AsyncStorage.setItem('ape:localUserId', '');
    });
    // EVERY guest sign-in (owner 2026-11-20) [MD:D72]: the privacy notice on the
    // main menu, then the intro video again. Not for the web preview's dev
    // auto-guest, which runs on every browser reload.
    if (!auto) {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      (require('../../features/intro/screenIntros') as typeof import('../../features/intro/screenIntros')).oweGuestStart();
    }
    setEntitlement('anonymous');
    // Still a guest: there is no account to buy with, so no return to the
    // Paywall (and no landing return riding along with it).
    paywallReturn().dropPaywallReturn();
    toHome();
    } catch {
      setError('Could not start Guest Mode. Please try again.');
    } finally {
      end();
    }
  };

  // WEB PREVIEW ONLY (dev): auto-enter Guest Mode once so the browser preview
  // boots straight into the app. __DEV__-guarded via devBypass + Platform gate,
  // so the phone dev client and release builds are untouched. See devMode.ts.
  // ONCE PER APP LOAD (owner 2026-09-29): it used to fire on EVERY visit to
  // this screen, so in the preview Settings → SIGN IN (and every other
  // "sign in" button) bounced straight back into guest mode — you could never
  // reach the form, sign in, or ever see Log out. Only the boot visit
  // auto-enters; any later visit is deliberate and shows the form.
  useEffect(() => {
    if (Platform.OS === 'web' && devBypass('webPreviewAutoGuest') && !autoGuestDoneThisLoad) {
      autoGuestDoneThisLoad = true;
      void (async () => {
        // Preserve the dev wordmark tier across the auto-guest wipe
        // (2026-08-31): guest entry clears every ape:* key and persists
        // 'anonymous', which stomped the stored tier on every web reload —
        // the browser-iterate workflow re-paywalled itself each boot. Same
        // web + devBypass gate as the auto-guest itself.
        // A read failed → no tier to restore (dev-only preview tier; the
        // auto-guest still runs instead of dying as an unhandled rejection).
        const kept = await AsyncStorage.getItem(DEV_ENTITLEMENT_KEY).catch(() => null);
        await enterGuest({ auto: true });
        if (kept === 'free' || kept === 'academy' || kept === 'lapsed') setEntitlement(kept);
      })();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* CREATE ACCOUNT — email + password (+ optional access/promo code). */
  const onCreateAccount = async () => {
    setError(null);
    setInfo(null);
    if (!EMAIL_RE.test(email.trim())) {
      setError('Enter a valid email address.');
      return;
    }
    const pwIssue = passwordIssue(password);
    if (pwIssue) {
      setError(pwIssue);
      return;
    }
    if (!begin()) return;
    try {
      const result = await registerCommercialUser(email.trim(), password);
      if (!result.success) {
        setSignupRefused(/data breach|too short/i.test(result.error ?? ''));
        setError(result.error);
        return;
      }
      setSignupRefused(false);
      // EVERY NEW ACCOUNT GETS THE ONBOARDING (owner 2026-10-23: video, landing,
      // first-run guide on its first sign-in, even on a phone that has seen it).
      // The same reset as Settings → "Reset onboarding hints"; only for a
      // brand-new account, never one signing back in. Best-effort: a reset
      // that fails never blocks the finished sign-up.
      // Loaded on demand: app start stays inside its module cap (perfStartTrim).
      if (result.created) {
        await Promise.all([
          require('../../lib/coachMark').resetCoachMarks(),
          require('../../features/intro/screenIntros').resetScreenIntros(),
          require('../../features/lab/amplitudeOrientation').resetAmplitudeOrientation(),
          require('../../features/intro/onboardingFlow').resetOnboarding(),
        ]).catch(() => {});
      }
      // Optional access/promo code (owner 2026-08-21: comp accounts / event
      // offers). Best-effort AFTER the account exists — a bad or not-yet-live
      // code never blocks the finished signup; the user just lands as free.
      const code = accessCode.trim();
      let granted = false;
      if (code) {
        const redeem = await redeemAccessCode(code);
        if (redeem.ok) {
          granted = true;
          // Pick up the granted academy entitlement — and ASK FOR THE TIER, as
          // Settings → Redeem does (hunt 4, 2026-10-03). A refresh that failed
          // or lost the race to the sign-in read landed a comp-code account on
          // a locked Home with no word about the code it had just redeemed.
          const tier = await refreshEntitlement();
          if (redeem.status === 'granted' && tier !== 'academy') {
            setBusy(false);
            notify('Account created', REDEEM_GRANTED_NOT_REFRESHED, () => {
              hold();
              void claimAndProceed(toHome).finally(end);
            });
            return;
          }
        } else {
          // Account is created + signed in; surface why the code didn't apply so
          // an influencer/event user knows to retry it (Settings → Redeem code).
          setBusy(false);
          // 2026-09-11: was Alert.alert — a no-op on react-native-web, and this
          // dialog's Continue is the ONLY caller of claimAndProceed here, so on
          // web the account was created and the user was then stranded on the
          // sign-in screen with no way forward.
          notify('Account created', `${redeem.message}\n\nYou can add a code later in Settings.`, () => {
            // Busy through the claim (night bug pass 2, 2026-10-01): the form
            // was live again here for up to the claim's 13 s, and a Guest Mode
            // or LOGIN tapped in that window ran beside it.
            hold();
            void claimAndProceed(toHome).finally(end);
          });
          return;
        }
      }
      // Mock entitlement → 'free' post-signup (server truth once wired). In
      // production setEntitlement no-ops; a granted code was already applied via
      // refreshEntitlement above, so only default to 'free' when nothing granted.
      if (!granted) setEntitlement('free');
      await claimAndProceed(toHome); // brand-new account → claims silently
    } catch {
      // Network audit 2026-09-11: a `finally` with no `catch` cleared the spinner
      // and said NOTHING. On a flaky connection the primary button flashed once
      // and the user was left staring at an unchanged screen with no idea whether
      // the account had been created.
      setError('Couldn’t reach the Academy — check your connection and try again.');
    } finally {
      end();
    }
  };

  /* LOGIN — returning user; "Stay logged in" remembers the session. */
  const onLogin = async () => {
    setError(null);
    setInfo(null);
    if (!EMAIL_RE.test(email.trim()) || !password) {
      setError('Enter your email and password.');
      return;
    }
    if (!begin()) return;
    try {
      const err = await signIn(email.trim(), password);
      if (err) {
        // After a refused CREATE ACCOUNT, "Email or password is incorrect" is a
        // dead end — there is no account to log in to (owner, TestFlight
        // 2026-09-29: a tester kept trying LOGIN and gave up). Say so.
        // Otherwise the way out shows on the FIRST miss, not the second (owner
        // 2026-11-06; logs 2026-09-29: one person tried 12 times in 3 minutes).
        const wrong = /incorrect/i.test(err);
        setError(
          signupRefused && wrong
            ? 'There is no account for this email yet — the password you chose when creating it was rejected, so it was never created. Tap SUGGEST A STRONG PASSWORD, then CREATE ACCOUNT.'
            : wrong
              ? LOGIN_NOT_MATCHED
              : err,
        );
        return;
      }
      // A HALF-CREATED ACCOUNT does not go in (toddler hunt 2026-10-14, item
      // 7): signed in, but its app record was never made. Only a definitive
      // "no record" signs out — a failed or uncertain read goes in as before.
      if ((await checkMyAccountRecord()) === 'missing') {
        await signOutHalfCreatedAccount();
        setError(ACCOUNT_SETUP_UNFINISHED_SIGN_IN);
        return;
      }
      await claimAndProceed(toMain); // [12] 2026-09-07: toMain lands on Home (MainTabs initialRoute = Course Selection), same as create-account
    } catch {
      setError('Couldn’t reach the Academy — check your connection and try again.');
    } finally {
      end();
    }
  };

  /* FORGOT PASSWORD — send the 6-digit recovery code, then switch to the in-app
   * recovery panel (no deep link needed; see features/auth/api.ts). */
  const onResetPassword = async () => {
    setError(null);
    setInfo(null);
    if (!EMAIL_RE.test(email.trim())) {
      setError('Enter your email above first, then tap Reset via email.');
      return;
    }
    if (!begin()) return;
    try {
      const err = await requestPasswordReset(email.trim());
      if (err) {
        setError(err);
        return;
      }
      // A (re)sent code supersedes any earlier one, so it must be verified again.
      verifiedFor.current = null;
      setResetCode('');
      // RESEND CODE keeps the new password the user already typed (bug hunt
      // 2026-09-29) — only the first send starts the panel empty.
      if (mode !== 'recovery') setNewPassword('');
      setMode('recovery');
      /**
       * ⛔ "IF" IS LOAD-BEARING — do not shorten this to "We emailed a code".
       *
       * `resetPasswordForEmail` returns 200 for an address with NO account, on
       * purpose: answering truthfully would let anyone test whether an email is
       * registered. Measured 2026-09-25: the auth log shows a /recover 200 with
       * no user's `recovery_sent_at` moving — i.e. exactly that case, live.
       *
       * The old copy stated flatly that a code had been sent. For someone whose
       * signup had failed (see the weak-password mapping in features/auth/api)
       * no account existed, nothing was ever sent, and they sat waiting on an
       * email that was never coming — which is precisely the "never got the
       * email" report. Naming the condition costs one word and turns a dead end
       * into a checkable one.
       */
      setInfo(
        `If an account exists for ${email.trim()}, we’ve emailed it a 6-digit code — enter it below with your new password. Nothing arriving? That address may not have an account yet, so create one instead.`,
      );
    } catch {
      setError('Couldn’t send the reset email — check your connection and try again.');
    } finally {
      end();
    }
  };

  /* SET NEW PASSWORD — verify the emailed code (establishes a recovery session),
   * then update the password and drop straight into the app. */
  const onSubmitNewPassword = async () => {
    setError(null);
    setInfo(null);
    // "123 456" pasted from the email is the same code (item 10b).
    const code = normalizeResetCode(resetCode);
    if (!/^\d{6}$/.test(code)) {
      setError('Enter the 6-digit code from the email.');
      return;
    }
    const pwIssue = passwordIssue(newPassword);
    if (pwIssue) {
      setError(pwIssue);
      return;
    }
    if (!begin()) return;
    try {
      const addr = email.trim().toLowerCase();
      // A RESET IN PROGRESS IS REMEMBERED (toddler hunt 2026-10-14, item 8):
      // a valid code signs the device in before the new password is set, so
      // an app closed now must not open into the account next time
      // (SplashScreen signs it out). Set BEFORE the code is checked (and kept
      // set on a retry whose code already verified — its session is live).
      await markPasswordResetPending();
      if (verifiedFor.current !== addr) {
        const verifyErr = await verifyRecoveryOtp(email.trim(), code);
        if (verifyErr) {
          // No recovery session came of it (an earlier verified code's would
          // still be live): nothing for the next launch to sign out.
          if (!recoverySession.current) void clearPasswordResetPending();
          // Offline / stalled is not a wrong code (night bug pass 2,
          // 2026-10-01): blaming the code sent the person to request a new
          // one when only the connection had failed.
          // Nor is "too many attempts" (toddler 2026-12-01): blaming the code
          // sent them to request a new one, which the same limit refuses.
          const rateLimited = /too many/i.test(verifyErr) ? verifyErr : null;
          setError(
            rateLimited ??
              (/offline/i.test(verifyErr) ? verifyErr : 'That code is incorrect or expired. Request a new one and try again.'),
          );
          return;
        }
        verifiedFor.current = addr;
        recoverySession.current = true;
      }
      const updateErr = await updatePassword(newPassword);
      if (updateErr) {
        setError(updateErr);
        return;
      }
      // verifyOtp left an active session; the password is now updated → go in.
      await clearPasswordResetPending();
      // A half-created account recovering its password (item 7): no record,
      // no way in — signed out, with the step that finishes it.
      if ((await checkMyAccountRecord()) === 'missing') {
        verifiedFor.current = null;
        recoverySession.current = false;
        setMode('main');
        await signOutHalfCreatedAccount();
        setError(ACCOUNT_SETUP_UNFINISHED_SIGN_IN);
        return;
      }
      verifiedFor.current = null;
      recoverySession.current = false; // going in (a takeover Cancel signs it out)
      setMode('main');
      await claimAndProceed(toMain); // single-device claim on recovery sign-in
    } catch {
      setError('Couldn’t reach the Academy — check your connection and try again.');
    } finally {
      end();
    }
  };

  const cancelRecovery = () => {
    // A VERIFIED code left a live recovery session (bug pass 2, 2026-09-30).
    // Cancelling kept it: the person stood on the sign-in screen actually
    // signed in, and the next launch took them into the account with no new
    // password set and no single-device claim. Cancel means not signed in.
    if (verifiedFor.current !== null || recoverySession.current) {
      recoverySession.current = false;
      markIntentionalSignOut();
      // Bounded + forced local (night bug pass 2) — see the takeover Cancel.
      // The reset is over once that sign-out lands (item 8) — cleared after
      // it, so a close in between still signs out at the next launch.
      void signOutThisDevice()
        .then(() => clearPasswordResetPending())
        .finally(end);
      // Busy until it lands (bug pass 3): a LOGIN tapped straight after Cancel
      // had its fresh session deleted by this sign-out finishing late.
      hold();
    } else {
      void clearPasswordResetPending();
    }
    verifiedFor.current = null;
    setMode('main');
    setError(null);
    setInfo(null);
    setResetCode('');
    setNewPassword('');
  };

  // ANDROID BACK during recovery = Cancel (bug hunt 2026-09-29). RETURN is
  // hidden in recovery (see [27] below) so only Cancel leaves the flow, but the
  // hardware back button still popped the screen — or exited the app from the
  // root sign-in entry — abandoning a reset whose code was already emailed.
  // Focus-scoped (pattern hunt P13, 2026-10-02): a screen pushed over sign-in
  // (the public glossary) gets its own BACK.
  const onRecoveryBack = useCallback(() => {
    // Not mid-request (bug pass 2): BACK while the code was being verified
    // "cancelled" the panel, then the in-flight verify + update finished
    // and signed the person in anyway. The visible Cancel is hidden while
    // busy for the same reason; BACK waits too.
    if (inFlight.current) return true;
    cancelRecovery();
    return true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);
  useBackWhileFocused(mode === 'recovery', onRecoveryBack);

  // Terms / Privacy on the academy site — the same pages and fallback words as
  // the Paywall's links (PaywallScreen openPolicy).
  const openPolicy = (path: 'terms' | 'privacy') => {
    Linking.openURL(`https://www.proaudiotrainingacademy.com/${path}`).catch(() => {
      notify(
        'Page unavailable',
        `We couldn’t open the page — visit proaudiotrainingacademy.com/${path} in your browser.`,
      );
    });
  };

  // ANDROID BACK while a request is in flight = wait (night bug pass 2) — the
  // twin of hiding RETURN above.
  useBackWhileFocused(busy, swallowBack);

  return (
    <View style={styles.root}>
      {/* Top-right RETURN — for someone who arrived here on purpose (e.g. a guest
          who tapped "Sign in" from a calculator) and changed their mind: go back
          and continue, rather than declining and having to reinitiate the login
          (owner 2026-08-13). Only shown when there's a screen to return to, so it
          never appears on the app's own sign-in entry point. */}
      {/* [27] (2026-09-07): suppressed during password recovery — a code has
          already been emailed and only Cancel is meant to leave that flow;
          RETURN silently abandoned the reset with no confirmation. */}
      {/* Hidden while a request is in flight too (night bug pass 2,
          2026-10-01): RETURN mid-LOGIN left the screen and the sign-in landed
          behind it with no device claim — the single-device guard then signed
          the person straight back out as "displaced". */}
      {navigation.canGoBack() && mode !== 'recovery' && !busy ? (
        <Pressable
          style={[styles.returnBtn, { top: insets.top + 8 }]}
          onPress={() => safeGoBack(navigation)}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Return without signing in"
        >
          <Text style={styles.returnText}>RETURN ›</Text>
        </Pressable>
      ) : null}
      <KeyboardAwareScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: insets.top + spacing.xxl, paddingBottom: insets.bottom + spacing.xxl },
        ]}
        keyboardShouldPersistTaps="handled"
        bottomOffset={24}
      >
        {/* Header — logo + wordmark */}
        <View style={styles.header}>
          <BrandLogo size={104} />
          <Text style={styles.wordmark}>
            Pro Audio <Text style={styles.wordmarkAccent}>Training Academy</Text>
          </Text>
        </View>

        {/* Beta pricing note on signup (Booth 2026-07-18). */}
        {/* Beta-pricing note removed from the login screen (user request 2026-07-26);
            still shown on the plan/paywall screens via COPY.betaPricingNote. */}

        {/* Credentials */}
        {/* [26] (2026-09-07): LOCKED in recovery — the 6-digit code was mailed to
            THIS address, and verifyRecoveryOtp() uses the live field value, so an
            edit here failed with "That code is incorrect or expired" (blaming the
            code for a changed email). Cancel → edit the address → resend. */}
        <TextField
          label={mode === 'recovery' ? 'Email (code sent here)' : 'Email'}
          value={email}
          onChangeText={setEmail}
          placeholder="you@email.com"
          keyboardType="email-address"
          editable={mode !== 'recovery'}
        />
        {mode === 'recovery' ? (
          /* ---- In-app password recovery (OTP; no deep link) ---- */
          <>
            <Text style={styles.codeHint}>
              Enter the 6-digit code we emailed you, then choose a new password. The code expires shortly — tap
              Resend if it doesn’t arrive.
            </Text>
            <TextField
              label="6-digit code"
              value={resetCode}
              onChangeText={setResetCode}
              placeholder="123456"
              keyboardType="number-pad"
            />
            <TextField label="New password" value={newPassword} onChangeText={setNewPassword} password />

            {error && (
              // A11Y (2026-09-05): every sign-in failure rendered as a plain Text,
              // so a screen reader never announced it. Assertive: the user is
              // blocked until they act on it.
              <Text style={styles.error} accessibilityLiveRegion="assertive" accessibilityRole="alert">
                {error}
              </Text>
            )}
            {info && (
              <Text style={styles.info} accessibilityLiveRegion="polite">
                {info}
              </Text>
            )}

            {busy ? (
              <View style={styles.busyWrap} accessibilityLiveRegion="polite">
                <ActivityIndicator color={colors.amber} accessibilityLabel="Working, please wait" />
              </View>
            ) : (
              <View style={styles.btnStack}>
                <StudioButton label="Set New Password" variant="primary" onPress={onSubmitNewPassword} />
                <StudioButton label="Resend Code" variant="secondary" onPress={onResetPassword} />
                <StudioButton label="Cancel" variant="secondary" onPress={cancelRecovery} />
              </View>
            )}
          </>
        ) : (
          <>
            <TextField label="Password" value={password} onChangeText={setPassword} password />
            {/* Measured 2026-09-25: 16 signups in 24 h were rejected for a
                breached password against 9 that succeeded — every new account
                took about three tries. The server's leaked-password check
                cannot be run client-side (features/auth/authErrorCopy), so say
                what it wants BEFORE the first attempt. */}
            <Text style={styles.codeHint}>
              New account? Choose a password you don’t use anywhere else — a few unrelated words is ideal. Passwords
              found in known data breaches are rejected.
            </Text>
            {/* One tap to a password the breach check will accept (owner,
                2026-09-29). Shown in full so it can be saved or written down. */}
            <StudioButton label="Suggest a strong password" variant="secondary" small onPress={onSuggestPassword} />
            {suggested && suggested === password ? (
              <Text style={styles.suggested} selectable>
                Your new password: <Text style={styles.suggestedPw}>{suggested}</Text>
                {'\n'}Save it (your phone may offer to) or write it down, then tap CREATE ACCOUNT.
              </Text>
            ) : null}

            {/* Optional organization / promo access code + its explanation. */}
            <TextField
              label="Access or promo code (optional)"
              value={accessCode}
              onChangeText={setAccessCode}
              placeholder="Enter a code, including any dashes"
              autoCapitalize="characters"
            />
            <Text style={styles.codeHint}>
              If you have a code, type it exactly as it was given to you, including the dashes (-).
            </Text>

            {/* Error / info */}
            {error && (
              // A11Y (2026-09-05): every sign-in failure rendered as a plain Text,
              // so a screen reader never announced it. Assertive: the user is
              // blocked until they act on it.
              <Text style={styles.error} accessibilityLiveRegion="assertive" accessibilityRole="alert">
                {error}
              </Text>
            )}
            {info && (
              <Text style={styles.info} accessibilityLiveRegion="polite">
                {info}
              </Text>
            )}

            {/* Actions */}
            {busy ? (
              <View style={styles.busyWrap} accessibilityLiveRegion="polite">
                <ActivityIndicator color={colors.amber} accessibilityLabel="Working, please wait" />
              </View>
            ) : (
              <View style={styles.btnStack}>
                <StudioButton label="Create Account" variant="primary" onPress={onCreateAccount} />
                <StudioButton label="Login" variant="secondary" onPress={onLogin} />
                <StudioButton label="Guest Mode (Free) No Account Needed" variant="secondary" onPress={enterGuest} />
                {/* "Browse the Glossary" removed (owner 2026-10-09): it was added on
                    2026-09-10 to keep the welcome pop-up's "no account required"
                    promise, and that pop-up is off. Guest Mode is the no-account door,
                    and it leads through the onboarding video. PublicGlossary stays for
                    website deep links (/glossary/<slug>). */}
              </View>
            )}

            {/* Sign-up terms (Apple 1.2, 2026-10-15): agreeing to the Terms is
                part of creating an account. Same academy-site pages the Paywall
                links; each is its own accessible link. */}
            <View style={styles.termsRow}>
              <Text style={styles.termsText}>By creating an account you agree to the </Text>
              <Pressable
                onPress={() => openPolicy('terms')}
                hitSlop={8}
                accessibilityRole="link"
                accessibilityLabel="Terms of Service"
              >
                <Text style={[styles.termsText, styles.footerLink]}>Terms of Service</Text>
              </Pressable>
              <Text style={styles.termsText}> and </Text>
              <Pressable
                onPress={() => openPolicy('privacy')}
                hitSlop={8}
                accessibilityRole="link"
                accessibilityLabel="Privacy Policy"
              >
                <Text style={[styles.termsText, styles.footerLink]}>Privacy Policy</Text>
              </Pressable>
              <Text style={styles.termsText}>.</Text>
            </View>

            {/* Footer — password reset */}
            {/* A11Y (2026-09-06): the reset link was a nested Text tap with no
                role and a ~19 pt target. A real Pressable with hitSlop now. */}
            <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', flexWrap: 'wrap' }}>
              <Text style={styles.footerText}>Forgot password? </Text>
              <Pressable
                onPress={busy ? undefined : onResetPassword}
                disabled={busy}
                hitSlop={12}
                accessibilityRole="link"
                accessibilityLabel="Reset password via email"
              >
                <Text style={[styles.footerText, styles.footerLink]}>Reset via email</Text>
              </Pressable>
            </View>
            {/* The glossary allowance belongs here too (owner 2026-09-13,
                governance R7): this screen is the EARLIEST place a person
                chooses Guest Mode, and a guest gets the same 14 a week as any
                other free tier. The shared COPY string is reused rather than
                retyped so the number lives in ONE place across all three
                surfaces (About sheet, paywall, here) and cannot go stale on
                one of them. This whole note is already muted 12 pt, so the
                allowance needs no styling of its own to read as a caveat.
                SHORT form here: the full sentence wrapped this note to three
                lines and pushed its tail below the fold on a Pixel, and the
                membership clause is an upsell on a screen where the person
                has not chosen anything yet. */}
            <Text style={styles.guestNote}>
              Guest Mode is free — but your progress isn’t saved without an account.{' '}
              {COPY.glossaryFreeAllowanceShort}
            </Text>
          </>
        )}
      </KeyboardAwareScrollView>

      {/* First-run greeting, shown OVER the login screen (user request
          2026-07-23) — TURNED OFF 2026-09-19 at the owner's request: "for now
          turn off the very first pop up before the login gate".

          ⛔ OFF, NOT DELETED. The overlay, its ratified copy and its 9-second
          governed dwell all still exist in features/intro/AppWelcomeOverlay —
          re-enable by restoring this one line. "For now" means exactly that,
          so nothing about it was unpicked. */}
      {/* <AppWelcomeOverlay /> */}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.screenBg },
  returnBtn: {
    position: 'absolute',
    right: 16,
    zIndex: 10,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.steelBorder,
    backgroundColor: 'rgba(20,20,20,0.72)',
  },
  returnText: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 0.9, color: colors.textSecondary },
  // Tablet (owner 2026-09-29): the sign-in form is a form, not a page - it
  // sits in a centred column the popup width wide (+ its own 20 pt padding)
  // instead of fields and buttons 984 pt wide. No-op on a phone.
  scroll: { paddingHorizontal: 20, gap: 16, width: '100%', maxWidth: POPUP_MAX_W + 40, alignSelf: 'center' },
  header: { alignItems: 'center', gap: spacing.sm, marginTop: 6 },
  wordmark: { fontFamily: fonts.oswaldBold, fontSize: 21, color: colors.textPrimary, paddingVertical: 5 },
  wordmarkAccent: { fontFamily: fonts.oswaldMedium, color: colors.amber },
  // Beta pricing note (Booth 2026-07-18).
  betaNote: { fontFamily: fonts.barlowRegular, fontSize: 13.5, lineHeight: 19, color: colors.amberLabel },
  // Access-code explanation (user request 2026-07-22).
  codeHint: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 18, color: colors.textSub, marginTop: -8 },
  suggested: { fontFamily: fonts.barlowRegular, fontSize: 13.5, lineHeight: 20, color: colors.textSecondary },
  suggestedPw: { fontFamily: fonts.barlowSemiBold, color: colors.amber, letterSpacing: 0.4 },
  error: { fontFamily: fonts.barlowMedium, fontSize: 13, lineHeight: 19, color: colors.red },
  info: { fontFamily: fonts.barlowMedium, fontSize: 13, lineHeight: 19, color: colors.green },
  busyWrap: { height: 48, alignItems: 'center', justifyContent: 'center' },
  btnStack: { gap: 12 },
  footerText: { textAlign: 'center', fontFamily: fonts.barlowRegular, fontSize: 13, color: '#888888' },
  footerLink: {
    fontFamily: fonts.barlowSemiBold,
    color: colors.amber,
    textShadowColor: 'rgba(255,180,0,.4)',
    textShadowRadius: 6,
    textShadowOffset: { width: 0, height: 0 },
  },
  termsRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', flexWrap: 'wrap' },
  termsText: { textAlign: 'center', fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 18, color: colors.textSub },
  guestNote: { textAlign: 'center', fontFamily: fonts.barlowRegular, fontSize: 12, color: colors.textMuted },
});
