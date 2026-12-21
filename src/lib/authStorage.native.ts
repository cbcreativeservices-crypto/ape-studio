/**
 * authStorage (native) — encrypted persistence for the Supabase auth session.
 *
 * SECURITY (vibe-security 2026-09-04): the session JWT + refresh token must NOT
 * sit in AsyncStorage (plaintext on disk, trivially readable on a rooted /
 * jailbroken device). Here it lives in the OS keychain / keystore via
 * `expo-secure-store`.
 *
 * expo-secure-store is a NATIVE module, and its JS entry resolves that module
 * at IMPORT time — on a dev client built BEFORE the module was added, a static
 * `import` throws "Cannot find native module 'ExpoSecureStore'" and red-screens
 * the whole app. So it is loaded through a guarded `require`: if the native
 * module is absent (a stale dev client), we fall back to AsyncStorage so the
 * app still boots, and it auto-upgrades to the keychain once the client is
 * rebuilt. Release builds always ship the native module (config plugin), so
 * they always get the keychain.
 *
 * expo-secure-store caps a single value at ~2 KB and a Supabase session can be
 * larger, so keychain values are CHUNKED: the base key holds either the value
 * or a "__sbchunks__:N" marker, and the N parts live at `<key>.0 … <key>.N-1`.
 *
 * The `.native.ts` / `.ts` split (Metro platform resolution) keeps this out of
 * the web bundle entirely; web uses AsyncStorage.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

type SecureStoreModule = typeof import('expo-secure-store');

// Guarded load: a literal require so Metro still bundles the package, wrapped so
// a missing native module (stale client) degrades to AsyncStorage instead of
// crashing at import.
let SecureStore: SecureStoreModule | null = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires, global-require
  const mod = require('expo-secure-store') as SecureStoreModule;
  // Touch a member so the native-module binding resolves HERE (inside the try),
  // not lazily on first call.
  SecureStore = typeof mod?.getItemAsync === 'function' ? mod : null;
} catch {
  SecureStore = null;
}

/** True on a build that actually carries the ExpoSecureStore native module. */
export const secureStoreAvailable = SecureStore != null;

const CHUNK = 1800; // bytes, safely under the ~2 KB SecureStore limit
const MARKER = /^__sbchunks__:(\d+)$/;

/** SecureStore keys allow only [A-Za-z0-9._-]; Supabase keys already comply,
 *  but sanitise defensively so a future key can never throw. */
const safe = (k: string) => k.replace(/[^A-Za-z0-9._-]/g, '_');

async function secureGet(store: SecureStoreModule, key: string): Promise<string | null> {
  const head = await store.getItemAsync(safe(key));
  if (head == null) return null;
  const m = MARKER.exec(head);
  if (!m) return head;
  const n = Number(m[1]);
  let out = '';
  for (let i = 0; i < n; i++) {
    const part = await store.getItemAsync(safe(`${key}.${i}`));
    if (part == null) return null; // torn write — treat as absent
    out += part;
  }
  return out;
}

async function secureRemove(store: SecureStoreModule, key: string): Promise<void> {
  const head = await store.getItemAsync(safe(key));
  const m = head ? MARKER.exec(head) : null;
  if (m) {
    const n = Number(m[1]);
    for (let i = 0; i < n; i++) await store.deleteItemAsync(safe(`${key}.${i}`));
  }
  await store.deleteItemAsync(safe(key));
}

async function secureSet(store: SecureStoreModule, key: string, value: string): Promise<void> {
  await secureRemove(store, key); // clear any prior value/chunks first
  if (value.length <= CHUNK) {
    await store.setItemAsync(safe(key), value);
    return;
  }
  const n = Math.ceil(value.length / CHUNK);
  await store.setItemAsync(safe(key), `__sbchunks__:${n}`);
  for (let i = 0; i < n; i++) {
    await store.setItemAsync(safe(`${key}.${i}`), value.slice(i * CHUNK, (i + 1) * CHUNK));
  }
}

/** Supabase auth `storage` interface. Uses the keychain when the native module
 *  is present, else AsyncStorage (stale client / never on release). Every path
 *  is defensive: a keychain read error falls back to AsyncStorage (older
 *  copies only), a keychain WRITE error keeps the session in memory (SEC-16). */
/** Set once this install has been checked (SEC-17). */
// Outside the `ape:` namespace on purpose: the account wipes only touch `ape:*`,
// so the marker survives them and a wipe can never make a member's phone look
// freshly installed.
export const INSTALL_MARKER_KEY = 'apeInstall:checked';
let installCheck: Promise<void> | null = null;

/**
 * Same behaviour on both platforms after an uninstall (security audit
 * 2026-12-13, SEC-17): Android wipes the keystore on uninstall, but iOS keeps
 * keychain items, so a reinstalled iPhone app opened signed in to the old
 * session. A FRESH install is one whose AsyncStorage is completely empty on the
 * first session read (the app writes intro flags, meters and its device id on
 * every install that has run, and an app update keeps them). Only then is the
 * keychain session cleared. Any doubt keeps the session: a failed read of the
 * keys leaves everything as it is and checks again next launch, and a key that
 * lands first (another start-up write) only means no purge, never a sign-out.
 */
function checkInstall(store: SecureStoreModule, key: string): Promise<void> {
  if (!installCheck) {
    installCheck = (async () => {
      try {
        if (await AsyncStorage.getItem(INSTALL_MARKER_KEY)) return;
        const keys = await AsyncStorage.getAllKeys();
        if (keys.length === 0) {
          try {
            await secureRemove(store, key);
          } catch {
            /* nothing to purge, or the keychain is unreachable: keep going */
          }
        }
        await AsyncStorage.setItem(INSTALL_MARKER_KEY, '1');
      } catch {
        /* unknown: never sign anyone out on a doubt; check again next launch */
      }
    })();
  }
  return installCheck;
}

export const authStorage = {
  async getItem(key: string): Promise<string | null> {
    if (!SecureStore) return AsyncStorage.getItem(key);
    await checkInstall(SecureStore, key);
    try {
      return await secureGet(SecureStore, key);
    } catch {
      return AsyncStorage.getItem(key);
    }
  },
  async setItem(key: string, value: string): Promise<void> {
    if (!SecureStore) return AsyncStorage.setItem(key, value);
    // A failed keychain write no longer leaves a PLAINTEXT copy (security
    // audit 2026-12-13, SEC-16): the tokens stayed readable on a rooted phone
    // or in a device backup. The session now lives in memory for this run
    // only, and the next launch asks the person to sign in again. Any older
    // plaintext copy (from a fallback write before this fix) goes either way,
    // so it can never outlive the keychain value. Never throws: auth-js would
    // turn a throw here into a failed sign-in.
    try {
      await secureSet(SecureStore, key, value);
    } catch {
      /* memory-only session for this run (see above) */
    }
    try {
      await AsyncStorage.removeItem(key);
    } catch {
      /* nothing readable was written by this call */
    }
  },
  async removeItem(key: string): Promise<void> {
    if (!SecureStore) return AsyncStorage.removeItem(key);
    // Sign-out must never leave a readable token behind (toddler P2
    // 2026-12-02, FO1): before, a keychain delete that threw removed only the
    // AsyncStorage copy, so the next launch read the keychain and was signed
    // in again. Retry the head alone (a missing head reads as signed out even
    // if chunks linger), else overwrite it with 'null' (auth-js parses it as
    // "no session"). The AsyncStorage copy goes either way: the account wipe
    // never sweeps `sb-*` keys, and a fallback write may have left one. Only
    // when the head could be neither deleted nor overwritten (the token still
    // reads back) does this re-throw — after the AsyncStorage remove — so
    // auth-js's signOut fails ("Couldn't sign out") instead of claiming it.
    const store = SecureStore;
    // A flag, not the error's truthiness: a falsy rejection value must still
    // count as "the token still reads back" (checker 2026-12-02).
    let stuck = false;
    let stuckError: unknown;
    try {
      await secureRemove(store, key);
    } catch {
      try {
        await store.deleteItemAsync(safe(key));
      } catch {
        try {
          await store.setItemAsync(safe(key), 'null');
        } catch (e) {
          stuck = true;
          stuckError = e;
        }
      }
    }
    // A refusal here goes to auth-js too: a plaintext copy may remain, so the
    // sign-out must not be claimed.
    await AsyncStorage.removeItem(key);
    if (stuck) throw stuckError ?? new Error('auth session could not be removed from the keychain');
  },
};
