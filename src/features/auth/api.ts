/**
 * Auth API — session plumbing for sign-in, sign-up, recovery and sign-out.
 * Account registration itself is commercial-only: AuthScreen calls
 * registerCommercialUser (features/commercial/commercialAuth.ts), which uses
 * ensureSession below and then the register_commercial_user RPC. Never touch
 * tables directly.
 */
import { supabase } from '../../lib/supabase';
import { safeSession, safeSessionResult } from '../../lib/getSessionSafe';
import { isRealAccount } from '../commercial/realAccount';
import { markIntentionalSignOut } from './intentionalSignOut';
import { softDeadline, withDeadline } from '../../lib/boundedCall';

/**
 * Every auth WRITE is bounded too (night bug pass 1, 2026-10-01). The reads
 * were bounded on 2026-09-21; signIn / signUp / the recovery calls were not,
 * and supabase-js has no fetch timeout. A socket that stops answering —
 * the stall this app has seen — left LOGIN / CREATE ACCOUNT / SET NEW
 * PASSWORD on a spinner with every button hidden and, on the app's own entry
 * screen, no RETURN either: force-quit was the only way out. A stall now
 * resolves as an error whose message says "timeout", which friendlyAuthError
 * already maps to the offline line, and the form comes back for a retry.
 */
export const AUTH_CALL_MS = 30000;
const orTimeoutError = (e: unknown) => ({ data: null, error: e as Error });

/**
 * ⛔ A LATE SUCCESS IS NOT A SIGN-IN (night bug pass 2, 2026-10-01).
 *
 * The deadline above stops WAITING; it cannot cancel the request. A sign-in
 * that answers after it (a socket that stalls past 30 s still delivers — iOS
 * gives a request 60) saves the session and emits SIGNED_IN anyway, while the
 * form is showing "you appear to be offline". The person was then signed in
 * behind the sign-in screen with no single-device claim: RETURN walked them
 * into the account, a Guest Mode tapped before it landed was overtaken by it,
 * and the next launch went straight in. So a call that has been given up on
 * and later brings a session signs this device back out — unless a NEWER
 * attempt has started since, whose outcome is the one the person is waiting on.
 */
let signInAttempt = 0;
async function boundedSignIn<T extends { data: { session?: unknown } | null }>(
  run: () => Promise<T>,
  label: string,
): Promise<T | { data: null; error: Error }> {
  const mine = ++signInAttempt;
  const call = run();
  try {
    return await withDeadline(() => call, label, AUTH_CALL_MS);
  } catch (e) {
    void call.then(
      (late) => {
        // signOutThisDevice re-checks for a newer sign-in before it removes
        // anything (night bug pass 3) — one may start during its server wait.
        if (!late?.data?.session || mine !== signInAttempt) return;
        markIntentionalSignOut();
        void signOutThisDevice();
      },
      () => {},
    );
    return orTimeoutError(e);
  }
}

// The pure helpers live in authErrorCopy.ts so they can be unit-tested without
// standing up the Supabase client. Re-exported here so every existing call site
// (AuthScreen imports EMAIL_RE / passwordIssue from this module) is unchanged.
import {
  checkAccountRecord,
  classifyUserLookup,
  existingAccountSignInError,
  friendlyAuthError,
  normalizeResetCode,
  type AccountLookup,
  type RecordAnswer,
  type RowRead,
} from './authErrorCopy';
export { friendlyAuthError, EMAIL_RE, passwordIssue } from './authErrorCopy';

/**
 * Ensure an authed session for the (email, password) pair.
 * - Fresh email → signUp creates the account + session.
 * - Email already has an account (e.g. retry after a failed
 *   register_commercial_user, app reinstall) → fall back to
 *   signInWithPassword so the flow is resumable.
 * Returns an error message to display, or null on success.
 *
 * Model-A assumption: email confirmation is DISABLED. If signUp comes back
 * with a user but NO session, confirmation is ON — surfaced as a build-config
 * error (backend-session concern, not fixable client-side).
 */
export async function ensureSession(email: string, password: string): Promise<string | null> {
  const existing = await safeSession(supabase.auth.getSession(), 'auth/api');
  // ⚠️ Not `existing.data.session`. A guest holding the glossary's temporary
  // device key HAS a session, and returning null here would tell the Auth
  // screen "you are already signed in" — so the account they came to create
  // would never be created. signUp / signInWithPassword below REPLACE the
  // anonymous session, which is exactly what should happen.
  const current = existing.data.session;
  if (isRealAccount(current)) {
    // ⛔ ONLY when it is the SAME account (bug hunt 2026-09-29). A real session
    // survives a half-finished CREATE ACCOUNT (signUp succeeded, the
    // registration RPC failed) and a password recovery that verified its code.
    // Returning null for ANY real session meant the next CREATE ACCOUNT — say
    // after fixing a typo in the email — silently finished registration on the
    // OLD account and signed the person into it. Same email → resume; any other
    // email → drop that session and create the account that was asked for.
    const sessionEmail = (current?.user?.email ?? '').trim().toLowerCase();
    if (sessionEmail && sessionEmail === email.trim().toLowerCase()) return null;
    // scope 'local' (bug pass 2, 2026-09-30): dropping the half-created
    // session on THIS device must not revoke the account's other sessions.
    markIntentionalSignOut();
    // signOutThisDevice (night bug pass 3, 2026-10-01) — local scope, bounded,
    // never rejects. A bare signOut() that stalled held CREATE ACCOUNT on a
    // spinner with every button hidden, and one that answered late removed the
    // account signUp below had just created. (signUp replaces the session
    // either way, so a failure here still changes nothing.)
    await signOutThisDevice();
  }

  const { data, error: signUpError } = await boundedSignIn(
    () => supabase.auth.signUp({ email, password }),
    'signUp',
  );
  if (!signUpError) {
    if (data?.session) return null;
    console.warn('[auth] signUp returned no session — email confirmation appears ENABLED (model-A violation).');
    return 'Your account was created, but sign-in needs email confirmation first. Check your inbox, then sign in — or email info@proaudiotrainingacademy.com if nothing arrives.';
  }

  /**
   * Email already registered → try signing in with the provided credentials.
   *
   * ⛔ ONLY for that case (owner 2026-09-20 bug pass). This fallback used to
   * run on ANY signUp failure and return the SIGN-IN error, so anything else
   * that can fail a brand-new signup — email signups switched off in the
   * dashboard, a server-side password-policy rejection, a provider 500 —
   * told the person creating an account "Email or password is incorrect."
   * about an account that does not exist. That is a dead end: the advice is
   * to fix a password they never set.
   */
  if (!/already|registered|exists|taken/i.test(signUpError.message)) {
    return friendlyAuthError(signUpError);
  }
  const signIn = await boundedSignIn(
    () => supabase.auth.signInWithPassword({ email, password }),
    'signIn',
  );
  if (!signIn.error) return null;
  // Surface the SIGN-IN failure (the operative one), mapped to offline copy when
  // it's a network error, rather than the stale signUp error. A wrong password
  // here says the email already has an account: we know that much.
  return existingAccountSignInError(signIn.error);
}

/**
 * Sign THIS DEVICE out even when the server cannot be reached (bug pass 3,
 * 2026-09-30) — for the two cases where the server has ALREADY decided this
 * device is out: the account was deleted, or another device took it over.
 *
 * supabase-js revokes on the server first and, when that request fails
 * (offline, a stall), returns { error } and KEEPS the local session. Ignored,
 * the app wiped the device, reset to Splash, found the session still there and
 * walked straight back in — a deleted account still signed in; a displaced
 * device re-displaced and re-wiped every poll. So: local scope, one retry, then
 * the local half of signOut() done directly (the stored session removed and
 * SIGNED_OUT emitted, exactly what signOut() does once its server call answers).
 *
 * NOT for an ordinary Log out, which deliberately refuses offline and says so.
 * Never rejects. The caller marks the sign-out intentional first.
 */
export async function signOutThisDevice(): Promise<void> {
  /**
   * ⛔ NO signOut() LEFT IN FLIGHT (night bug pass 3, 2026-10-01). This used to
   * call supabase-js's signOut and, after 8 s, give up waiting on it. The
   * deadline cannot cancel it: a stalled call that answered later still ran
   * signOut's local half — removing WHATEVER session was stored by then. Signed
   * back in meanwhile, the person lost the NEW session to the old call. So the
   * server half (revoking THIS session's token — a late answer touches only
   * that token) and the local half (removing the stored session) are now done
   * separately, and only the local half, which this function runs itself after
   * the bounded wait, can touch what is stored.
   */
  const gen = signInAttempt;
  const tokenOf = (s: unknown) => (s as { access_token?: string } | null)?.access_token ?? null;
  const token = tokenOf((await safeSession(supabase.auth.getSession(), 'signOutThisDevice')).data.session);
  if (token) {
    const revoke = () =>
      softDeadline<unknown>(
        async () => (await supabase.auth.admin.signOut(token, 'local')).error ?? null,
        new Error('signOut failed'),
        'signOut',
        8000,
      );
    if (await revoke()) await revoke(); // one retry, as before
  }
  // A NEWER SIGN-IN WON while the server half was waiting: its session is the
  // one stored now, and it is not this function's to remove. (A newer attempt
  // that has not landed, or failed, leaves the old token stored — removed.)
  if (gen !== signInAttempt) {
    const now = tokenOf((await safeSession(supabase.auth.getSession(), 'signOutThisDevice')).data.session);
    if (now !== token) return;
  }
  markIntentionalSignOut();
  const auth = supabase.auth as unknown as { _removeSession?: () => Promise<void> };
  if (typeof auth._removeSession === 'function') {
    // ⛔ A REFUSED LOCAL REMOVAL IS RETRIED, NOT SWALLOWED (toddler P2 check,
    // 2026-12-02, X1). authStorage.removeItem now REJECTS when the keychain
    // could neither delete nor overwrite the stored session (it still reads
    // back); the bounded wrapper turned that into "done" and the device carried on
    // as signed out. One direct retry of the local half — never the public
    // signOut(), whose server call could land late and remove a newer sign-in
    // — and only while no newer sign-in has started. A stall is not retried
    // (a second removal would race the first). Still never rejects.
    const removeLocal = () =>
      softDeadline<'removed' | 'threw' | 'stalled'>(
        async () => {
          try {
            await auth._removeSession?.();
            return 'removed';
          } catch {
            return 'threw';
          }
        },
        'stalled',
        'removeSession',
        5000,
      );
    if ((await removeLocal()) === 'threw' && gen === signInAttempt && (await removeLocal()) === 'threw') {
      console.warn('[auth] signOutThisDevice: the stored session could not be removed');
    }
  } else {
    // A supabase-js without the private local half: the public sign-out, bounded.
    await softDeadline(async () => void (await supabase.auth.signOut({ scope: 'local' })), undefined, 'signOut', 8000);
  }
}

/**
 * The deliberate, REFUSING sign-out (Guest Mode) without a call left in flight
 * (night bug pass 3, 2026-10-01). Same contract as `signOut({ scope: 'local' })`
 * — on any failure, `{ error }` and the session KEPT; a stall rejects with
 * "signOut timeout" — but the server half and the local half are split as in
 * signOutThisDevice, so a refused (timed-out) call can never land later and
 * remove a session the person signed into after the refusal.
 */
/** signOutLocalRefusing's error when the phone's keychain kept the stored
 *  sign-in (authStorage.removeItem re-threw). Exported so a caller can say THAT,
 *  not "check your connection" (owner rulings 2026-12-02, account). */
export const SIGN_OUT_STUCK_MESSAGE = 'signOut failed: the stored session could not be removed';

/** What the learner reads in that case (Guest Mode, Settings › Sign out). */
export const SIGN_OUT_STUCK_WORDS =
  'This phone couldn’t remove your saved sign-in, so you are still signed in. Close the app, open it again, and try again.';

/**
 * Did a failed sign-out stop because THIS PHONE kept the stored sign-in, not
 * because the Academy could not be reached? signOutLocalRefusing says so with
 * SIGN_OUT_STUCK_MESSAGE; supabase's own signOut instead re-throws the
 * keychain's error (authStorage.removeItem), which is neither an auth-js error
 * nor a deadline. Either way only when a real account still reads back — an
 * unknown read keeps the connection wording (rulings checker 2026-12-02).
 */
export async function signOutStuckOnPhone(error: unknown): Promise<boolean> {
  const e = Object(error) as { message?: unknown };
  const msg = typeof e.message === 'string' ? e.message : '';
  if (msg !== SIGN_OUT_STUCK_MESSAGE && ('__isAuthError' in e || /timeout/i.test(msg))) return false;
  const { result, timedOut } = await safeSessionResult(supabase.auth.getSession(), 'signOut/stuck');
  return !timedOut && isRealAccount(result.data.session);
}

export async function signOutLocalRefusing(ms: number): Promise<{ error: Error | null }> {
  // Not safeSession: its timeout reads as "no session", which would skip the
  // server half and drop a live account locally. A stalled read refuses.
  let session: unknown;
  try {
    const got = await withDeadline(() => supabase.auth.getSession(), 'signOut', ms);
    session = got.data.session;
    // ⛔ AN EXPIRED TOKEN ON A DEAD CONNECTION IS STILL STORED (hunt 10,
    // 2026-10-03). auth-js answers it FAST as `{ session: null, error:
    // AuthRetryableFetchError }` — read as "no session", the server half was
    // skipped and the local half REMOVED the account offline, which is the
    // one thing this refusing sign-out exists not to do (supabase-js's own
    // signOut refuses here too). Refused like any other offline failure.
    const err = (got as { error?: { name?: string } | null }).error;
    if (!session && err?.name === 'AuthRetryableFetchError') return { error: err as Error };
  } catch (e) {
    return { error: e as Error };
  }
  const token = (session as { access_token?: string } | null)?.access_token ?? null;
  if (token) {
    let error: Error | null;
    try {
      error = (await withDeadline(async () => (await supabase.auth.admin.signOut(token, 'local')).error, 'signOut', ms)) ?? null;
    } catch (e) {
      return { error: e as Error }; // the stall: "signOut timeout after …"
    }
    // As supabase-js: a token the server no longer knows (401/403/404) is
    // already signed out there, and the local half goes ahead.
    const status = (error as { status?: number } | null)?.status;
    if (error && status !== 401 && status !== 403 && status !== 404) return { error };
  }
  // Re-marked: the caller's 8 s marker can lapse across the two bounded waits.
  markIntentionalSignOut();
  const auth = supabase.auth as unknown as { _removeSession?: () => Promise<void> };
  if (typeof auth._removeSession !== 'function') {
    return await withDeadline(() => supabase.auth.signOut({ scope: 'local' }), 'signOut', ms).catch((e: unknown) => ({
      error: e as Error,
    }));
  }
  // A refused removal (the session still reads back — authStorage.removeItem
  // rejects only then) is a failure like any other: { error }, never "signed
  // out" (toddler P2 check, 2026-12-02, X1). The caller re-reads the session.
  const removed = await softDeadline<'removed' | 'threw' | 'stalled'>(
    async () => {
      try {
        await auth._removeSession?.();
        return 'removed';
      } catch {
        return 'threw';
      }
    },
    'stalled',
    'removeSession',
    5000,
  );
  if (removed === 'threw') return { error: new Error(SIGN_OUT_STUCK_MESSAGE) };
  return { error: null };
}

export async function signIn(email: string, password: string): Promise<string | null> {
  const { error } = await boundedSignIn(
    () => supabase.auth.signInWithPassword({ email, password }),
    'signIn',
  );
  return friendlyAuthError(error);
}

/**
 * Password recovery — fully IN-APP (no deep link / URL scheme).
 *
 * The native app has no URL scheme (app.json) and detectSessionInUrl is off, so
 * the default emailed magic-LINK can never return to the app — a locked-out user
 * would be unrecoverable. Instead we use the 6-digit recovery OTP:
 *   1. requestPasswordReset → sends the recovery email.
 *   2. user reads the CODE from the email and enters it in-app.
 *   3. verifyRecoveryOtp(email, code) → establishes a recovery session.
 *   4. updatePassword(newPw) → sets the new password on that session.
 *
 * OWNER SETUP (one-time, Supabase dashboard → Auth → Email Templates → "Reset
 * Password"): the template MUST include the {{ .Token }} variable so the email
 * carries the 6-digit code. The default template only has {{ .ConfirmationURL }},
 * whose link is inert here. Auth config, not DB schema — outside the freeze.
 */
export async function requestPasswordReset(email: string): Promise<string | null> {
  const { error } = await withDeadline(
    () => supabase.auth.resetPasswordForEmail(email),
    'resetPasswordForEmail',
    AUTH_CALL_MS,
  ).catch(orTimeoutError);
  return friendlyAuthError(error);
}

/** Back-compat alias (older call sites). */
export const resetPassword = requestPasswordReset;

/** Verify the 6-digit recovery code → recovery session. Returns error or null. */
export async function verifyRecoveryOtp(email: string, token: string): Promise<string | null> {
  const { error } = await boundedSignIn(
    () => supabase.auth.verifyOtp({ email, token: normalizeResetCode(token), type: 'recovery' }),
    'verifyOtp',
  );
  return friendlyAuthError(error);
}

/** An updateUser that timed out or lost the connection may still have landed. */
let updateUnanswered = false;

/** Set a new password on the active (recovery) session. Returns error or null. */
export async function updatePassword(newPassword: string): Promise<string | null> {
  const { error } = await withDeadline(
    () => supabase.auth.updateUser({ password: newPassword }),
    'updateUser',
    AUTH_CALL_MS,
  ).catch(orTimeoutError);
  // ALREADY THAT PASSWORD = DONE (night bug pass 2, 2026-10-01). An update that
  // timed out can still land; the retry then sent the same password and the
  // server's "should be different from the old password" fell through to the
  // generic failure — a SET NEW PASSWORD that could never succeed, for a
  // password that was already set. The recovery code proved the address, and
  // the account's password is exactly the one asked for.
  // ONLY AFTER AN EARLIER ATTEMPT WENT UNANSWERED (night bug pass 3): on a
  // first try the same answer means the person typed their CURRENT password —
  // the server's own "should be different" line says so, and is shown.
  const code = (error as { code?: string } | null)?.code;
  if (
    updateUnanswered &&
    (code === 'same_password' || /different from the old password/i.test(error?.message ?? ''))
  ) {
    updateUnanswered = false;
    return null;
  }
  if (!error) updateUnanswered = false;
  else if (/timeout|network|fetch/i.test(error.message ?? '')) updateUnanswered = true;
  return friendlyAuthError(error);
}

/**
 * A half-created account (toddler hunt 2026-10-14, item 7): sign THIS device
 * out — bounded, never rejects, the local session removed even offline.
 */
export async function signOutHalfCreatedAccount(): Promise<void> {
  markIntentionalSignOut();
  await signOutThisDevice();
}

/* ── The account record and the deleted-account lookup (toddler hunt
 * 2026-10-14, items 7 + 9). The rules are pure, in authErrorCopy.ts; these
 * are the reads they are given. */

/** Is there a users row for this auth uid? Scoped to `auth_id` (never trust
 *  RLS to leave one row — myUserRow.ts). The error is RETURNED, not
 *  swallowed: the checker must tell "no row" from "could not read". */
async function readUsersRowPresence(uid: string): Promise<RowRead> {
  const { data, error } = await withDeadline(
    async () => await supabase.from('users').select('id').eq('auth_id', uid).maybeSingle(),
    'users row check',
    10000,
  );
  if (error) return { error };
  return { found: !!data };
}

/**
 * Does the signed-in ACCOUNT have its app record (the users row)? 'missing'
 * only on a definitive answer, read twice with the session confirmed in
 * between (the cold-start race); anything uncertain is 'unknown', which
 * callers treat as "carry on".
 */
export async function checkMyAccountRecord(): Promise<RecordAnswer> {
  return checkAccountRecord({
    readSession: async () => {
      const { result, timedOut } = await safeSessionResult(supabase.auth.getSession(), 'accountRecord');
      if (timedOut) return 'unknown';
      const session = result.data.session;
      return { uid: session?.user?.id ?? null, real: isRealAccount(session) };
    },
    readRow: readUsersRowPresence,
  });
}

/**
 * After delete_my_account timed out on the client (item 9): ask the auth
 * server whether this account still exists. Bounded; never rejects.
 */
export async function lookUpDeletedAccount(): Promise<AccountLookup> {
  try {
    const res = await withDeadline(async () => await supabase.auth.getUser(), 'getUser after delete', 10000);
    return classifyUserLookup(res);
  } catch {
    return 'unknown';
  }
}

/**
 * Re-check the SIGNED-IN person's password before an account deletion (exit
 * flow D2, 2026-10-15). Sign-in is email + password only, so recent
 * authentication is signInWithPassword with the current session's own email.
 *
 * Bounded by boundedSignIn, but its late-success sign-out (right for the login
 * form) is switched off for this call by superseding the attempt: the person
 * is already signed in, and a slow re-check must never log them out. Same
 * user id or it is refused. Never rejects. Returns null on success, else the
 * person-facing reason.
 */
export async function confirmCurrentPassword(password: string): Promise<string | null> {
  try {
    const { result, timedOut } = await safeSessionResult(supabase.auth.getSession(), 'confirmCurrentPassword');
    if (timedOut) return friendlyAuthError({ message: 'timeout' });
    const user = result?.data?.session?.user;
    if (!user?.email) return 'We couldn’t confirm who is signed in. Sign out, sign back in, and try again.';
    const res = await boundedSignIn(
      () => supabase.auth.signInWithPassword({ email: user.email!, password }),
      'reauth',
    );
    // This attempt is now settled for the person. A re-check that timed out and
    // answers later must NOT trigger boundedSignIn's late-success sign-out —
    // they were signed in all along — so mark it superseded.
    signInAttempt += 1;
    if (res.error) return friendlyAuthError(res.error);
    if (res.data?.user?.id && res.data.user.id !== user.id) {
      return 'We couldn’t confirm who is signed in. Sign out, sign back in, and try again.';
    }
    return null;
  } catch (e) {
    return friendlyAuthError({ message: (e as Error)?.message ?? 'timeout' }) ?? 'Something went wrong. Try again.';
  }
}
