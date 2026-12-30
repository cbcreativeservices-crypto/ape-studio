/**
 * Public / networking profile (Booth 2026-07-11) — the commercial user's own
 * details for the employer + networking directory. DEVICE-LOCAL for now: the
 * backend profile table + the employer-visibility consent are FROZEN this
 * session, so this persists to AsyncStorage and the server sync is pending
 * (ROUTE TO GOVERNANCE). We deliberately collect NO sensitive data beyond an
 * email — name, audio interests, and a single contact-consent flag only.
 *
 * DECIDED 2026-09-17 (owner): the email STAYS device-local, permanently. There
 * is no direct-email route and none is planned, because employer and member
 * contact already works through in-app requests addressed by an anonymous
 * token, with accept / decline / block / report. Syncing the address would add
 * a weaker second route and turn a value that never leaves the phone into
 * stored, account-linked personal data on the store privacy forms. So the
 * pending "server sync" referred to above applies to the LISTING fields (bio,
 * interests, primary interest), never to the email.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { armSaveFailureReport } from '../storage/saveFailureNotice';
import {
  fetchMyRegistryListing,
  fetchMyRegistryName,
  saveMyRegistryName,
  setRegistryListing,
} from './api';

/** Audio interest areas the user can flag for networking (multi-select). */
export const INTEREST_TOPICS = [
  'Live Sound',
  'Studio Recording',
  'Mixing',
  'Mastering',
  'Music Production',
  'Musician / Artist',
  'Podcasting',
  'Broadcast',
  'Film & Game Audio',
  'System Design & Install',
  'RF / Wireless',
  'Audio Networking (Dante)',
  'Live Streaming',
  'DJ',
  'Corporate AV',
  'Education',
  'Sales',
  'Repair & Electronics',
] as const;

export type PublicProfile = {
  name: string;
  /** The name the user wants shown on their public Registry profile (user
   *  request 2026-07-22). Falls back to `name` when blank. */
  registryName: string;
  email: string;
  interests: string[];
  /** One interest promoted as the user's PRIMARY focus (user request 2026-07-18). */
  primaryInterest: string;
  /** Optional very-short biography (user request 2026-07-18). */
  bio: string;
  /** Consent to be listed for employers/networking contact. Default OFF. */
  contactConsent: boolean;
  /** User opt-in to appear in the public Pro Registry directory (user request
   *  2026-07-23). Can only be turned ON once name + registryName are filled;
   *  must be ON for the user to be shown. Default OFF.
   *  Email is NOT part of that gate (owner 2026-09-17) — it never leaves the
   *  device and nothing reads it, so it cannot be a requirement for listing. */
  showInRegistry: boolean;
};

export const EMPTY_PUBLIC_PROFILE: PublicProfile = {
  name: '',
  registryName: '',
  email: '',
  interests: [],
  primaryInterest: '',
  bio: '',
  contactConsent: false,
  showInRegistry: false,
};

const KEY = 'ape:publicProfile';

/** The private user name's limit (toddler hunt 2026-10-14, item 10a): the
 *  field had none. The input carries it as maxLength, and a save clamps it —
 *  so a paste or an older stored value can never write past it. */
export const USER_NAME_MAX = 60;

/** The profile with its user name held to USER_NAME_MAX. */
export function clampUserName(p: PublicProfile): PublicProfile {
  return p.name.length > USER_NAME_MAX ? { ...p, name: p.name.slice(0, USER_NAME_MAX) } : p;
}

/**
 * ⛔ A DEVICE READ THAT THREW IS NOT AN EMPTY PROFILE (evening hunt 1,
 * 2026-10-02). The load answered EMPTY_PUBLIC_PROFILE for a read that failed,
 * the same as for a fresh install, and ProfileScreen saves the WHOLE object on
 * the first keystroke — so one character typed wrote blanks over the stored
 * user name, contact email (device-only by owner ruling: there is no other
 * copy), interests and bio. The class the shared safe store closes (P1); this
 * file escaped the ratchet because its comments happen to say "read failed".
 *
 * The same write happened to a profile typed into BEFORE the load landed (it
 * waits on two network reads): the screen keeps what was typed and drops the
 * load, then saved the empty-based object whole.
 *
 * Now the screen holds an `UnreadBaseline` — what it SHOWED — whenever its
 * copy is not the stored record (the load failed, or has not been applied).
 * A save with a baseline reads the device copy first: still unreadable → the
 * device copy is left alone (the edit lives for this session, the server
 * syncs still run); readable → only the fields the user actually changed are
 * laid over the stored record. Per screen, not module state: another screen's
 * successful load must not switch this screen's guard off.
 */
export type UnreadBaseline = {
  /** What the screen showed when its copy stopped tracking the stored one. */
  shown: PublicProfile;
  /** The stored record, once read back (filled in by the first save). */
  stored: PublicProfile | null;
};

/** The baseline for a screen whose copy is not the stored record yet. */
export function unreadBaseline(shown: PublicProfile = EMPTY_PUBLIC_PROFILE): UnreadBaseline {
  return { shown, stored: null };
}

function parseLocal(raw: string | null): PublicProfile {
  if (!raw) return EMPTY_PUBLIC_PROFILE;
  try {
    return { ...EMPTY_PUBLIC_PROFILE, ...JSON.parse(raw) };
  } catch {
    return EMPTY_PUBLIC_PROFILE; // damaged: nothing usable to keep
  }
}

/** Lay over `stored` only the fields that differ between `next` and `shown`. */
function changedOnto(stored: PublicProfile, shown: PublicProfile, next: PublicProfile): PublicProfile {
  const out: Record<string, unknown> = { ...stored };
  const sh = shown as unknown as Record<string, unknown>;
  for (const [k, v] of Object.entries(next)) {
    if (JSON.stringify(sh[k]) !== JSON.stringify(v)) out[k] = v;
  }
  return out as PublicProfile;
}

export async function loadPublicProfile(): Promise<PublicProfile> {
  return (await loadPublicProfileChecked()).profile;
}

/** The load, saying whether the DEVICE copy was actually read. */
export async function loadPublicProfileChecked(): Promise<{ profile: PublicProfile; deviceReadFailed: boolean }> {
  let local: PublicProfile = EMPTY_PUBLIC_PROFILE;
  let readFailed = false;
  try {
    local = parseLocal(await AsyncStorage.getItem(KEY));
  } catch {
    readFailed = true;
    local = EMPTY_PUBLIC_PROFILE;
  }
  // registryName is the ONE field that is server-backed (2026-08-29): the
  // printed certificate and the public QR verifier must resolve to the same
  // name, and it has to survive a reinstall. The server copy wins when present;
  // a guest or an offline read falls back to the device value.
  // A failed read throws (2026-10-01); here it falls back to the device value,
  // exactly as before.
  let remoteRead = true;
  const remote = await fetchMyRegistryName().catch(() => {
    remoteRead = false;
    return null;
  });
  // ⛔ A FAILED READ IS NOT "THE SERVER HOLDS NO NAME" (hunt 12, 2026-10-04).
  // Noted as null, the very next keystroke in ANY field (savePublicProfile
  // always queues the name sync) pushed the DEVICE copy — a stand-in that may
  // be older than the server's (changed on another phone) — over the name the
  // certificate and the QR verifier print. After a failed read only a name
  // the person actually edits is sent.
  noteSyncedRegistryName(remoteRead ? remote : local.registryName.trim() || null);
  if (remote) local = { ...local, registryName: remote };
  // The LISTING is server-truth, not a device preference: the public page's
  // existence — and its contents — must not depend on which phone you last
  // used. When a listing exists the server copy IS the published text, so it
  // wins; when there is none, the device draft stands.
  //
  // A FAILED read is not "not listed". When the server cannot be reached the
  // device draft still stands — there is nothing better to show — but the
  // switch's position is then a guess, and the screen has to be able to say so
  // rather than assert a privacy state it did not verify.
  const read = await fetchMyRegistryListing();
  registryStateKnown = read.state !== 'unavailable';
  // ⛔ AN UNREAD LISTING IS NOT PUBLISHED FROM THE DRAFT (hunt 12, 2026-10-04).
  // savePublicProfile queues the listing sync on every keystroke while the
  // draft says "listed", and that sync is `set_registry_listing(on: true)`.
  // After a FAILED read the draft is a guess — a page unlisted from another
  // phone read ON here — so one keystroke in the private email box put the
  // page back up, public. Only an EDIT to the published fields is sent.
  if (!registryStateKnown) lastSyncedListing = listingSig(local);
  if (read.state === 'listing') {
    const listing = read.listing;
    adultConfirmed = listing.adultConfirmed;
    local = { ...local, showInRegistry: listing.listed };
    if (listing.listed) {
      local = {
        ...local,
        bio: listing.bio || local.bio,
        interests: listing.interests.length ? listing.interests : local.interests,
        primaryInterest: listing.primaryInterest || local.primaryInterest,
      };
    }
  }
  // 'none' (no session) deliberately leaves the device draft ALONE, exactly as
  // before. Forcing the switch off here looked tempting — a guest has no public
  // page — but getSession() can read null for a heartbeat during a cold boot,
  // and a boot-time write that silently flips a member's own privacy setting is
  // the same failure class as the boot entitlement downgrade. The draft is
  // harmless: publishing needs a session, so an on-looking switch on a guest
  // device has never published anything.
  return { profile: local, deviceReadFailed: readFailed };
}

/** Whether this account has already attested 18+, so the prompt is asked once. */
let adultConfirmed = false;
export function isAdultConfirmed(): boolean {
  return adultConfirmed;
}

/** FALSE when the last listing read failed, so the registry switch on screen is
 *  showing the device draft rather than a verified server state. Module-level
 *  like `adultConfirmed` above, for the same reason: it is a property of the
 *  last load, not of the profile object. Optimistic before the first load —
 *  there is nothing to be unsure about yet. */
let registryStateKnown = true;
export function isRegistryStateKnown(): boolean {
  return registryStateKnown;
}

/** Recorded against every consent event so we can show WHAT was agreed to.
 *  Bump whenever the published field set or the disclosure copy changes. */
export const REGISTRY_POLICY_VERSION = '2026-08-30.1';

/* --- registryName server sync (debounced) ---------------------------------
 * ProfileScreen calls savePublicProfile on EVERY keystroke (an immediate
 * device-local write, by design). A naive server push here would mean one
 * UPDATE per character typed. So the server write is coalesced: it fires only
 * after the field has been idle, and only when the value actually changed from
 * what the server already has. AsyncStorage still writes immediately — the
 * local copy stays the UI's source of truth.
 */
const REGISTRY_SYNC_IDLE_MS = 1200;
let registrySyncTimer: ReturnType<typeof setTimeout> | null = null;
let lastSyncedRegistryName: string | null = null;

/** Call after a server read so an unchanged value never re-writes (after a
 *  FAILED read, with the device value shown: it is not to be pushed unedited). */
function noteSyncedRegistryName(v: string | null): void {
  lastSyncedRegistryName = v;
}

/* The server's community-rules filter can refuse a certificate name (R7,
 * 2026-10-27). The sync is fire-and-forget, so the refusal is told to whoever
 * is listening — the Profile screen shows it under the field, and clears it on
 * the next accepted save. Never shown for a plain failure (offline): that keeps
 * the local copy and retries on the next edit, as before. */
export const REGISTRY_NAME_REFUSED =
  'That name wasn’t saved: it looks like it breaks our community rules. Use the name you want printed on your certificates.';
type NameRefusedListener = (refused: boolean) => void;
const nameRefusedListeners = new Set<NameRefusedListener>();
export function onRegistryNameRefused(cb: NameRefusedListener): () => void {
  nameRefusedListeners.add(cb);
  return () => void nameRefusedListeners.delete(cb);
}

/** Told when the server refused a change because the name is locked (first certificate earned). */
export const REGISTRY_NAME_LOCKED =
  'This name locked when you earned your first certificate. To correct it, email info@proaudiotrainingacademy.com.';
const nameLockedListeners = new Set<() => void>();
export function onRegistryNameLocked(cb: () => void): () => void {
  nameLockedListeners.add(cb);
  return () => void nameLockedListeners.delete(cb);
}

function queueRegistryNameSync(name: string): void {
  const trimmed = name.trim();
  if (!trimmed || trimmed === lastSyncedRegistryName) return;
  if (registrySyncTimer) clearTimeout(registrySyncTimer);
  registrySyncTimer = setTimeout(() => {
    registrySyncTimer = null;
    void saveMyRegistryName(trimmed).then((r) => {
      if (r.ok) lastSyncedRegistryName = r.name;
      if (r.ok || r.refused) nameRefusedListeners.forEach((cb) => cb(!r.ok));
      if (!r.ok && r.locked) nameLockedListeners.forEach((cb) => cb());
    });
  }, REGISTRY_SYNC_IDLE_MS);
}

/**
 * Publish / unpublish the registry page. Awaited and returns success, unlike
 * the name sync — this one changes what the public can see, so the UI has to
 * be able to revert the switch when the write fails rather than showing a
 * privacy state the server does not share.
 */
export async function setRegistryVisible(
  on: boolean,
  p: PublicProfile,
  opts?: { adult?: boolean },
): Promise<boolean> {
  // OFF CANCELS A PENDING PUBLISH (hunt 9, 2026-10-03). An About-you edit
  // while listed queues a debounced `on: true` sync holding that profile, and
  // savePublicProfile only re-queues while listed — so switching OFF inside
  // the debounce left it armed, and 1.5 s later it put the page back up,
  // public, under a switch reading off.
  if (!on) cancelListingSync();
  // A FAILED "LIST ME" LEAVES NOTHING ARMED (bug pass 1, CODE-1-14). The
  // switch's own save queues the debounced `on: true` sync as it flips ON; if
  // this write then fails the screen reads OFF, and that sync must not put
  // the page up a moment later when the network is back. While this write is
  // out the debounced sync waits for its answer instead of racing it.
  listingSwitchWritesOut++;
  let ok: boolean;
  try {
    ok = await writeListing(on, p, opts);
  } finally {
    listingSwitchWritesOut--;
  }
  if (!ok) cancelListingSync();
  else if (on) lastSyncedListing = listingSig(p);
  return ok;
}

/** The listing RPC itself, shared by the switch and the debounced edit sync. */
async function writeListing(on: boolean, p: PublicProfile, opts?: { adult?: boolean }): Promise<boolean> {
  const ok = await setRegistryListing({
    on,
    adult: opts?.adult ?? adultConfirmed,
    // Only what the user agreed to publish is sent — never the email, never
    // the private account name, never progress.
    bio: on ? p.bio : undefined,
    interests: on ? p.interests : undefined,
    primaryInterest: on ? p.primaryInterest : undefined,
    policyVersion: REGISTRY_POLICY_VERSION,
  });
  if (ok && on && opts?.adult) adultConfirmed = true;
  return ok;
}

/** Push edited bio/interests to an ALREADY-LISTED profile. No-op when private:
 *  nothing about an unlisted account is ever stored on the server. */
export async function syncRegistryListing(p: PublicProfile): Promise<boolean> {
  if (!p.showInRegistry) return true;
  return writeListing(true, p);
}

/* --- published-content sync (debounced, same shape as the name sync) ------ */
const LISTING_SYNC_IDLE_MS = 1500;
let listingSyncTimer: ReturnType<typeof setTimeout> | null = null;
let lastSyncedListing = '';
/** Switch writes (setRegistryVisible) still out; the debounced sync waits. */
let listingSwitchWritesOut = 0;

function cancelListingSync(): void {
  if (listingSyncTimer) {
    clearTimeout(listingSyncTimer);
    listingSyncTimer = null;
  }
}

/** The PUBLISHED fields only — what a listing sync would send. */
function listingSig(p: PublicProfile): string {
  return JSON.stringify([p.bio, p.interests, p.primaryInterest]);
}

function queueListingSync(p: PublicProfile): void {
  // Compare only the PUBLISHED fields — a keystroke in the private email box
  // must not re-publish the profile.
  const sig = listingSig(p);
  if (sig === lastSyncedListing) return;
  if (listingSyncTimer) clearTimeout(listingSyncTimer);
  const fire = () => {
    listingSyncTimer = null;
    // The switch's own write already sent these fields.
    if (sig === lastSyncedListing) return;
    // A switch write is out: wait for its answer. A failure there cancels this.
    if (listingSwitchWritesOut > 0) {
      listingSyncTimer = setTimeout(fire, LISTING_SYNC_IDLE_MS);
      return;
    }
    void syncRegistryListing(p).then((ok) => {
      if (ok) lastSyncedListing = sig;
    });
  };
  listingSyncTimer = setTimeout(fire, LISTING_SYNC_IDLE_MS);
}

/**
 * Account wipe (clearLocalAccountData / resetAllLocalStores pattern). The 18+
 * attestation and the "already on the server" sync markers are per-ACCOUNT
 * state held in module scope; without this the next account on the device
 * inherited the departing user's attestation (ProfileScreen skips the age
 * gate when isAdultConfirmed()) and a pending debounced sync could write the
 * departing user's name/listing under the new session.
 */
export function resetLocal(): void {
  adultConfirmed = false;
  lastSyncedRegistryName = null;
  lastSyncedListing = '';
  if (registrySyncTimer) {
    clearTimeout(registrySyncTimer);
    registrySyncTimer = null;
  }
  cancelListingSync();
}

export async function savePublicProfile(input: PublicProfile, unread?: UnreadBaseline | null): Promise<void> {
  const p = clampUserName(input);
  // ProfileScreen calls this on EVERY keystroke as `void savePublicProfile(pub)`,
  // so a rejecting write (storage full, a locked DB on Android) became an
  // unhandled rejection per character typed. The device write is best-effort:
  // swallow it here and still run the server syncs below, which is what the
  // durable copy depends on anyway.
  // A screen copy that is not the stored record is never written whole (see
  // UnreadBaseline).
  let toStore: PublicProfile | null = p;
  if (unread) {
    if (!unread.stored) {
      try {
        unread.stored = parseLocal(await AsyncStorage.getItem(KEY));
      } catch {
        toStore = null; // still unreadable: leave the stored copy alone
      }
    }
    if (unread.stored) toStore = changedOnto(unread.stored, unread.shown, p);
  }
  if (toStore) {
    const reportRefused = armSaveFailureReport();
    try {
      await AsyncStorage.setItem(KEY, JSON.stringify(toStore));
    } catch {
      // keep going — the in-memory profile is still the UI's source of truth —
      // but the edit not being kept on the device is told (owner 2026-10-03;
      // the shared notice is rate-limited, never one per keystroke).
      reportRefused();
    }
  }
  // A LISTED profile's bio/interests are published content, so edits have to
  // reach the public page — debounced the same way, and only while listed.
  // An unlisted profile pushes nothing: the server never holds a draft.
  // A save that reads NOT listed (the switch turned off, or reverted after a
  // failed "list me") leaves no publish armed behind it (CODE-1-14).
  if (p.showInRegistry) queueListingSync(p);
  else cancelListingSync();
  // Best-effort, debounced server sync of registryName only. Never awaited into
  // the caller's failure path: a guest or offline user must still be able to
  // edit their profile.
  queueRegistryNameSync(p.registryName);
}
