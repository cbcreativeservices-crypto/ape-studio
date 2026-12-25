/**
 * Expo push token registration + weekly-concept tap handling.
 * Native only — web has no Expo push pipeline.
 * Expo SDK 57: https://docs.expo.dev/versions/v57.0.0/sdk/notifications/
 */
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { COMMUNITY_VISIBLE } from '../../config/communityVisible';
import { supabase } from '../../lib/supabase';
import { safeSessionResult } from '../../lib/getSessionSafe';
import { sharedAppUserId } from '../account/appUserIdMemo';
import { payloadFromUnknown, type WeeklyConceptPayload } from './weeklyConcept';
// Required on first use (a notification arriving or tapped), not imported:
// push.ts is in the app-start graph and that graph is budgeted
// (test/perfStartTrim_20261004). Pure module — no native side.
const rules = (): typeof import('./communityRules') =>
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  require('./communityRules') as typeof import('./communityRules');
import { getLowLight, isLowLightUnreadable } from '../settings/lowLight';

// Type-only import — erased at runtime, never touches the native module.
import type * as NotificationsTypes from 'expo-notifications';

const CHANNEL_ID = 'weekly-concept';

/**
 * GUARDED LAZY REQUIRE (house rule — "never call a native module before a
 * build that contains it", the 2026-08-21 IAP lesson): a top-level
 * `import 'expo-notifications'` calls requireNativeModule('ExpoPushTokenManager')
 * at startup and HARD-CRASHES any dev client built before the module was added
 * ("[runtime not ready]" on 2026-08-27). Until a NEW EAS build ships the native
 * side, this returns null and every push feature fails soft.
 */
type NotificationsModule = typeof NotificationsTypes;
let notifMod: NotificationsModule | null | undefined;
export function getNotifications(): NotificationsModule | null {
  if (notifMod !== undefined) return notifMod;
  if (Platform.OS === 'web') {
    notifMod = null;
    return null;
  }
  try {
    // Probe the NATIVE side first via the optional API: requiring
    // expo-notifications on a build without it throws inside Metro's guarded
    // module loader, which RedBoxes in dev even around a try/catch
    // (house pattern: requireOptionalNativeModule — returns null, never throws).
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const core = require('expo-modules-core') as typeof import('expo-modules-core');
    if (!core.requireOptionalNativeModule('ExpoPushTokenManager')) {
      console.warn('[push] expo-notifications native module missing (needs a new dev build) — push disabled');
      notifMod = null;
      return null;
    }
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const m = require('expo-notifications') as NotificationsModule;
    m.setNotificationHandler({
      // A member alert (message / contact request) arriving while the app is
      // open is held out of the banner and silent in Low-Light Production
      // Mode — or while that mode's stored value is unreadable (owner rule:
      // nothing auto-appears). It still lands in the list. Every other kind
      // is presented exactly as before (communityRules.foregroundPresentation).
      handleNotification: async (n) =>
        rules().foregroundPresentation(
          rules().isCommunityData(n?.request?.content?.data),
          getLowLight() || isLowLightUnreadable(),
        ),
    });
    notifMod = m;
  } catch {
    console.warn('[push] expo-notifications native module missing (needs a new dev build) — push disabled');
    notifMod = null;
  }
  return notifMod;
}

type NavFn = (payload: WeeklyConceptPayload) => void;

let pending: WeeklyConceptPayload | null = null;

export function queueWeeklyConcept(payload: WeeklyConceptPayload): void {
  pending = payload;
}

export function flushWeeklyConceptNav(nav: NavFn): void {
  if (!pending) return;
  const next = pending;
  pending = null;
  nav(next);
}

/** Same contract as the weekly payload above, for the 7 LOCAL reminders.
 *  A cold-start tap resolves through getLastNotificationResponseAsync while
 *  App is still rendering its font-loading placeholder, so NavigationContainer
 *  is not mounted yet and the destination used to be dropped on the floor —
 *  the reminder opened the app at Home instead of Glossary/Awards. Park it
 *  here and drain from NavigationContainer's onReady. */
let pendingLocalDest: string | null = null;

export function queueLocalDest(dest: string): void {
  pendingLocalDest = dest;
}

export function flushLocalDestNav(go: (dest: string) => void): void {
  if (!pendingLocalDest) return;
  const next = pendingLocalDest;
  pendingLocalDest = null;
  go(next);
}

/**
 * TWO DIFFERENT IDENTITIES (verified in the DB 2026-08-30 — this bit me):
 *   notification_preferences.user_id            = public.users.id  (app id)
 *   notification_concept_subscriptions.user_id  = auth.users.id    (auth uid)
 * Their RLS policies encode exactly that difference. Writing the auth uid into
 * notification_preferences matches ZERO rows — and `.update().eq()` reports NO
 * error when it matches nothing, so the push token silently never saved.
 * Always resolve the app id before touching notification_preferences.
 */
async function appUserId(): Promise<string | null> {
  // ⚡ The uid from the STORED SESSION, not `getUser()` (perf decisions A,
  // owner-approved 2026-10-04): that was a round trip to the auth server
  // before the users-row read could start. RLS still authenticates the token
  // save. A read that did not come back (`timedOut`) is null — what a failed
  // `getUser()` gave before: "not saved", never a sign-out.
  const { result, timedOut } = await safeSessionResult(supabase.auth.getSession(), 'push');
  if (timedOut) return null;
  const uid = (result.data?.session as { user?: { id?: string } } | null)?.user?.id ?? null;
  if (!uid) return null;
  /* One users-row read per identity, shared with every other caller
     (features/account/appUserIdMemo). Scoped to the caller: an admin matches
     every row under `admin_all_users`, and `maybeSingle` errors on more than
     one just as `single` does. */
  const { id, error } = await sharedAppUserId(uid, async () => {
    const { data, error: e } = await supabase.from('users').select('id').eq('auth_id', uid).maybeSingle();
    if (e) return { id: null, error: e.message || 'users row read failed' };
    return { id: (data as { id: string } | null)?.id ?? null, error: null };
  });
  if (error) {
    console.warn('[push] app user lookup failed:', error);
    return null;
  }
  return id;
}

/**
 * NEVER REJECTS (evening hunt 1, 2026-10-02). The channel, permission and
 * permission-request calls above the token's own try can throw (Android
 * rejects a permission request with no foreground activity — the app was
 * backgrounded while the system dialog was coming up). Settings' master
 * Weekly switch awaits this AFTER showing itself ON: a throw skipped the row
 * and pref writes and the revert alike, so the switch read ON with nothing
 * saved behind it; the Phone-notifications switch's `void` call became an
 * unhandled rejection. A throw is "no token", which both callers handle.
 */
export async function registerAndSavePushToken(): Promise<string | null> {
  return (await registerAndSavePushTokenChecked()).token;
}

/**
 * The same, saying whether the token was actually STORED on the account
 * (evening hunt 2, 2026-10-02). A token is the device's address; the weekly
 * sender reads it from notification_preferences. A failed or no-match save
 * only logged, and Settings switched Weekly concepts on with no word — a
 * member whose token had never been stored was told it was saved and simply
 * never received one. `saved` is true only from an update that matched the
 * caller's row. Never rejects.
 */
export async function registerAndSavePushTokenChecked(): Promise<{ token: string | null; saved: boolean }> {
  try {
    return await registerAndSavePushTokenOnce();
  } catch (e) {
    console.warn('[push] registration failed:', e);
    return { token: null, saved: false };
  }
}

/** True once this Android build answered that it has no Google push setup
 *  (every Android build to 1.0.1): no connection or permission can fix that, so
 *  the alert switches say so instead of blaming either (owner 2026-12-24).
 *  A build with the setup never gives that error. */
let noGooglePush = false;
export function androidPushNotSetUp(): boolean {
  return noGooglePush;
}
/** expo-notifications' own words for a missing `googleServicesFile`
 *  (PushTokenModule.kt), kept apart from every network failure. */
function noteTokenFailure(e: unknown): void {
  if (Platform.OS !== 'android') return;
  const message = (e as { message?: unknown } | null)?.message;
  if (typeof message === 'string' && message.includes('Unable to get Firebase Messaging instance')) noGooglePush = true;
}

async function registerAndSavePushTokenOnce(): Promise<{ token: string | null; saved: boolean }> {
  // Asked afresh: with the permission refused below, the permission is what to tell.
  noGooglePush = false;
  const none = { token: null, saved: false };
  const Notifications = getNotifications();
  if (!Notifications) return none;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Weekly concepts',
      importance: Notifications.AndroidImportance.DEFAULT,
      vibrationPattern: [0, 180, 120, 180],
      lightColor: '#ffc64d',
    });
  }

  const existing = await Notifications.getPermissionsAsync();
  let status = existing.status;
  if (status !== 'granted') {
    const asked = await Notifications.requestPermissionsAsync();
    status = asked.status;
  }
  if (status !== 'granted') return none;

  const projectId =
    Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  if (!projectId) {
    console.warn('[push] missing eas.projectId');
    return none;
  }

  // ⚡ THE ACCOUNT LOOKUP RUNS BESIDE THE TOKEN FETCH (perf hunt 2026-10-03).
  // Both are network trips (Expo's push service; the users row)
  // and neither needs the other, but they ran one after the other while the
  // Weekly-concept and Phone-notifications switches waited. Started here, it
  // is awaited exactly where it was, so a throw still reaches the caller's
  // catch as before; on the early `return none` below nobody awaits it, and
  // the no-op catch keeps that unread result from being an unhandled rejection.
  const uidP = appUserId(); // app id — NOT the auth uid (see appUserId)
  uidP.catch(() => {});

  let token: string;
  try {
    token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
  } catch (e) {
    console.warn('[push] getExpoPushTokenAsync failed:', e);
    noteTokenFailure(e);
    return none;
  }

  const uid = await uidP;
  if (!uid) return { token, saved: false };

  const { data, error } = await supabase
    .from('notification_preferences')
    .update({
      expo_push_token: token,
      push_enabled: true,
      updated_at: new Date().toISOString(),
    })
    .eq('user_id', uid)
    .select('user_id');
  if (error) console.warn('[push] token save failed:', error.message);
  // A no-match update is NOT an error — say so loudly rather than pretending
  // the token is stored (the 2026-08-30 silent-failure lesson).
  // The uid is deliberately NOT logged (security pass 2026-09-11): console.*
  // is not stripped in release builds, so this line would write the account's
  // user UUID to logcat/os_log. The message alone is enough to diagnose.
  else if (!data?.length) console.warn('[push] token save matched no prefs row for the current user');
  return { token, saved: !error && !!data?.length };
}

function payloadFromResponse(
  response: NotificationsTypes.NotificationResponse | null,
): WeeklyConceptPayload | null {
  const content = response?.notification.request.content;
  if (!content) return null;
  const data = (content.data ?? {}) as Record<string, unknown>;
  return payloadFromUnknown({
    ...data,
    concept: data.concept ?? content.title,
  });
}

/** Tap payload from a LOCAL reminder (localSchedule.ts) — `dest` names an
 *  in-app destination the caller maps to a route. */
function localDestFromResponse(
  response: NotificationsTypes.NotificationResponse | null,
): string | null {
  const data = (response?.notification.request.content.data ?? {}) as Record<string, unknown>;
  if (data.type !== 'local') return null;
  return typeof data.dest === 'string' ? data.dest : '';
}

/** Cold-start park for a tapped MEMBER alert — the same contract as the two
 *  above: the tap can resolve before NavigationContainer mounts, so the path
 *  waits here and App's onReady drains it. */
let pendingCommunityPath: string | null = null;

export function queueCommunityPath(path: string): void {
  pendingCommunityPath = path;
}

/** Cold-start park for a tapped FORUM alert, drained by App's onReady. */
let pendingForumTap: { topicId: string; postId: string | null } | null = null;

export function queueForumTap(tap: { topicId: string; postId: string | null }): void {
  pendingForumTap = tap;
}

export function flushForumTapNav(go: (tap: { topicId: string; postId: string | null }) => void): void {
  if (!pendingForumTap) return;
  const next = pendingForumTap;
  pendingForumTap = null;
  go(next);
}

export function flushCommunityPathNav(go: (path: string) => void): void {
  if (!pendingCommunityPath) return;
  const next = pendingCommunityPath;
  pendingCommunityPath = null;
  go(next);
}

/**
 * This device's Expo push address, or null (no native module, no permission,
 * no project id, or the push service did not answer). Asks NOTHING — the
 * caller has already been through the permission prompt.
 */
export async function getExpoPushTokenOnly(): Promise<string | null> {
  try {
    const Notifications = getNotifications();
    if (!Notifications) return null;
    const perm = await Notifications.getPermissionsAsync();
    if (perm.status !== 'granted') return null;
    const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    if (!projectId) return null;
    return (await Notifications.getExpoPushTokenAsync({ projectId })).data ?? null;
  } catch (e) {
    noteTokenFailure(e);
    return null;
  }
}

export function attachWeeklyConceptPush(
  nav: NavFn,
  onLocal?: (dest: string) => void,
  community?: {
    /** A member alert was TAPPED: open this app path. */
    open: (path: string) => void;
    /** A member alert ARRIVED while the app is open: re-read the counts. */
    received?: () => void;
    /** A FORUM alert was tapped: open its thread (by navigation, never by a
     *  deep link: the forum has none). */
    openForum?: (tap: { topicId: string; postId: string | null }) => void;
  },
): () => void {
  const Notifications = getNotifications();
  if (!Notifications) return () => {};

  const route = (response: NotificationsTypes.NotificationResponse | null): boolean => {
    // A member alert first: its payload has no `concept`, but checking it
    // before the weekly parser keeps the two contracts from ever overlapping.
    const data = response?.notification.request.content.data;
    if (rules().isCommunityData(data)) {
      const tap = rules().communityTapFrom(data);
      const forum = rules().forumTapFrom(data);
      // Switched off: the tap just opens the app, never the hidden directory.
      if (COMMUNITY_VISIBLE && tap && community) community.open(rules().communityPath(tap));
      // A forum alert opens its thread (review 2026-11-07: it opened nothing).
      else if (COMMUNITY_VISIBLE && forum && community?.openForum) community.openForum(forum);
      return true;
    }
    const payload = payloadFromResponse(response);
    if (payload) {
      nav(payload);
      return true;
    }
    const dest = localDestFromResponse(response);
    if (dest !== null) {
      if (dest && onLocal) onLocal(dest);
      return true;
    }
    return false;
  };

  const sub = Notifications.addNotificationResponseReceivedListener((response) => {
    route(response);
  });
  const got = community?.received
    ? Notifications.addNotificationReceivedListener((n) => {
        if (rules().isCommunityData(n?.request?.content?.data)) community.received?.();
      })
    : null;

  // Fail-soft like the rest of this module: a rejection here must not become
  // an unhandled rejection at boot.
  void Notifications.getLastNotificationResponseAsync()
    .then((response) => {
      if (!route(response)) return;
      // Final round D: the clear can reject too — never an unhandled rejection.
      void Notifications.clearLastNotificationResponseAsync().catch(() => {});
    })
    .catch(() => {
      /* no cold-start payload available — nothing to route */
    });

  return () => {
    sub.remove();
    got?.remove();
  };
}
