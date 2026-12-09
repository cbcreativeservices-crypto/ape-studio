/**
 * SingleDeviceGuard (owner 2026-08-21) — enforces one active device per account.
 * Renders nothing; mounted once at the app root alongside the other guards.
 *
 * On mount and whenever the app returns to the foreground, it asks the server
 * whether THIS device is still the account's active device. If a newer device
 * has taken over (claim_device from that device), this one signs out, wipes local
 * account data, and returns to Splash → login. Fails OPEN: no session, un-migrated
 * backend, or any error → no action (never a spurious logout).
 */
import { useEffect, useRef } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import { notify } from '../../lib/confirm';
import { clearAppDialogs } from '../../components/AppDialog';
import { supabase } from '../../lib/supabase';
import { safeSession } from '../../lib/getSessionSafe';
import { isRealAccount } from '../commercial/realAccount';
import { navigationRef } from '../../navigation/navigationRef';
import { clearLocalAccountData, resetAllLocalStores } from './clearLocalAccountData';
import { isDisplaced } from './singleDevice';
import { markIntentionalSignOut } from '../auth/intentionalSignOut';
import { signOutThisDevice } from '../auth/api';
import { softDeadline } from '../../lib/boundedCall';
import { replayQueue } from '../study/sync';
import { replayQuizSubmissions } from '../quiz/api';
import { flushScenarioQueue } from '../study/scenarioHomework';
import { retryUnsentLabCredit } from '../lab/labCompletion';

/** Foreground displacement-poll interval — now just a BACKSTOP to the realtime
 *  subscription (which carries the instant case), so it runs slowly to reduce RPC
 *  traffic. Raised 8s→30s once realtime went live (owner 2026-09-10). */
const POLL_MS = 30000;

export function SingleDeviceGuard() {
  const handling = useRef(false);

  useEffect(() => {
    let alive = true;

    const check = async () => {
      if (handling.current) return;
      // Only meaningful for a signed-in account.
      const { data } = await safeSession(supabase.auth.getSession(), 'SingleDeviceGuard');
      // An anonymous device key is a session, but single-device enforcement is
      // about an ACCOUNT being used in two places. A guest cannot displace
      // anyone — and enforcing would sign them out of their own glossary.
      if (!isRealAccount(data.session)) return;
      // Do NOT enforce while on the login/boot screens. A device that just signed
      // in on the Auth screen but hasn't pressed "Continue" yet has NOT claimed
      // itself, so it reads as "displaced" (the other device is still active) —
      // enforcing here raced the claim popup and signed the device out before it
      // could take over, locking the account out of a 2nd-device login (owner bug
      // 2026-09-10). The Auth flow (claimAndProceed) owns the claim/cancel choice;
      // the guard only enforces once the user is actually inside the app.
      const route = navigationRef.isReady() ? navigationRef.getCurrentRoute()?.name : undefined;
      if (!route || route === 'Auth' || route === 'Splash') return;
      if (!(await isDisplaced())) return;
      if (!alive || handling.current) return;
      handling.current = true;
      try {
        // This guard handles its own navigation (reset to Splash below), so mark
        // the sign-out intentional — SessionExpiryGuard must not also reset.
        markIntentionalSignOut();
        // ⛔ scope 'local' (2026-09-30 day pass). supabase-js signs out
        // GLOBALLY by default — every session of the account, server-side. So
        // the displaced device revoked the NEW device's refresh token too, and
        // the device the person had just chosen to continue on was bounced to
        // the login screen at its next token refresh (within the hour).
        // signOutThisDevice (bug pass 3, 2026-09-30): `.catch` never saw a
        // failure — supabase-js RESOLVES { error } offline and keeps the
        // session, so the wipe + Splash below found it still there, walked back
        // in, and the next poll displaced and wiped the device again. The
        // server has already moved the account on; this device goes regardless.
        // Send queued study time FIRST (Comp A launch audit 2026-10-24, item 4).
        // clearLocalAccountData wipes the offline study queue, so minutes
        // studied offline on this phone were lost when another device signed
        // in. One bounded pass while the session is still here; whatever does
        // not go through in 5 s is lost exactly as before. Graded exam work is
        // not at risk: its queue survives the wipe (clearLocalAccountData KEEP).
        // ALL FOUR QUEUES (pass-1 code audit 2026-12-09, finding 1): the wipe
        // also drops the topic-quiz queue (rows carry no user), the scenario
        // queue and the unsent lab credit — only study time was sent, so a
        // graded quiz taken offline was lost here. Same four sends as
        // Settings › Log out and the Dashboard's sign-out, still bounded.
        await softDeadline(
          async () => {
            await Promise.allSettled([replayQueue(), replayQuizSubmissions(), flushScenarioQueue(), retryUnsentLabCredit()]);
          },
          undefined,
          'forced sign-out flush',
          5000,
        );
        await signOutThisDevice();
        await clearLocalAccountData();
        resetAllLocalStores();
        // Drop any confirm left open on the old screen — it would otherwise
        // reappear over Splash and run its handler (bug hunt 2026-09-29).
        clearAppDialogs();
        if (navigationRef.isReady()) {
          navigationRef.reset({ index: 0, routes: [{ name: 'Splash' as never }] });
        }
        notify(
          'Signed out',
          'Your account was signed in on another device. Only one device can be signed in at a time — sign in again to use this one.',
        );
      } finally {
        handling.current = false;
      }
    };

    // FALLBACK poll (owner 2026-09-10): while FOREGROUNDED, poll every POLL_MS so
    // a displaced device still signs out even if realtime is unavailable/dropped.
    // Realtime (below) carries the instant case; this is the backstop. Polling
    // stops in the background (no battery/network drain; iOS suspends timers there
    // anyway) and resumes + checks immediately on return.
    let poll: ReturnType<typeof setInterval> | undefined;
    const startPolling = () => {
      if (poll) return;
      poll = setInterval(() => void check(), POLL_MS);
    };
    const stopPolling = () => {
      if (poll) {
        clearInterval(poll);
        poll = undefined;
      }
    };

    void check();
    startPolling();
    const sub = AppState.addEventListener('change', (s: AppStateStatus) => {
      if (s === 'active') {
        void check();
        startPolling();
      } else {
        stopPolling();
      }
    });

    // TRUE REALTIME (owner 2026-09-10; APE_ACTIVE_DEVICE_REALTIME_2026_09_10.SQL
    // applied): subscribe to our OWN active_device row (RLS-scoped delivery). Any
    // change means another device may have claimed → re-run the same vetted
    // check() so a displaced device signs out within ~1s instead of waiting for
    // the poll. Reuses check() so realtime + poll share one sign-out path.
    //
    // CRASH FIX (owner-reported 2026-09-16): supabase-js `channel(topic)` returns
    // the EXISTING channel when one with that topic is still registered, and
    // `.on('postgres_changes', …)` THROWS on an already-joined channel ("cannot
    // add `postgres_changes` callbacks … after `subscribe()`"). Our cleanup's
    // removeChannel() is async, so a remount that beats the unsubscribe — Fast
    // Refresh, or the root re-rendering this guard on an auth change — got the
    // live channel back and took the whole app to the RootErrorBoundary. So:
    // drop any stale same-topic channel synchronously first, and treat realtime
    // as best-effort — if it cannot be set up we keep the poll and carry on,
    // which is the same fail-OPEN posture as the rest of this guard.
    //
    // ⛔ THAT FIX DID NOT HOLD — Sentry APE-STUDIO-5 caught the same error in
    // the wild on 2026-09-16. The diagnosis above is right; the remedy is not.
    // `removeChannel()` is ASYNCHRONOUS — the `void` in front of it says so —
    // so it does not drop the old channel before the very next line asks for
    // the same topic. The remount still won the race, still got the live
    // channel back, and still threw. The try/catch then downgraded us to
    // poll-only, so a displaced device waited for the poll instead of signing
    // out in ~1s: the feature quietly stopped working rather than crashing,
    // which is why it went unnoticed.
    //
    // A UNIQUE TOPIC PER MOUNT cannot collide, so there is no race left to
    // lose — this does not depend on cleanup finishing first. The sweep below
    // still runs, but now only to reap channels an earlier unmount left
    // behind; correctness no longer rests on it.
    const TOPIC_PREFIX = 'active_device_watch';
    const TOPIC = `${TOPIC_PREFIX}:${Math.random().toString(36).slice(2)}`;
    let channel: ReturnType<typeof supabase.channel> | undefined;
    try {
      for (const c of supabase.getChannels()) {
        if (c.topic.startsWith(`realtime:${TOPIC_PREFIX}`)) void supabase.removeChannel(c);
      }
      channel = supabase
        .channel(TOPIC)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'active_device' },
          () => void check(),
        )
        .subscribe();
    } catch {
      channel = undefined; // poll-only; never crash the app root over realtime.
    }

    return () => {
      alive = false;
      stopPolling();
      sub.remove();
      if (channel) void supabase.removeChannel(channel);
    };
  }, []);

  return null;
}
