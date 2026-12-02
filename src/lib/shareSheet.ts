/**
 * THE way to open a system share / save sheet (toddler P1 2026-12-01; owner
 * rule 2026-10-09: a sheet the app opened is not "leaving the app", so it must
 * not trip the leave-the-app audio mute). See systemSheet.ts for when the
 * mark ends and why `finally(endSheet)` is wrong for Android's Share.share.
 *
 *   await shareText({ message });                       // was Share.share({ message })
 *   await openSystemSheet(() => sh.shareAsync(uri, …)); // expo-sharing, print…
 *
 * Guard: test/toddler_shared_20261201 — a raw `Share.share(` / `.shareAsync(`
 * outside this file is on an allowlist that may only shrink.
 */
import { AppState, Platform, Share, type ShareContent, type ShareOptions } from 'react-native';
import { expectSystemSheet } from '../features/audio/leaveAppMute';
import { holdThroughSystemSheet } from './systemSheet';

/** Run `open` (which shows a system sheet) with the leave-the-app mute held off. */
export function openSystemSheet<T>(open: () => Promise<T>): Promise<T> {
  return holdThroughSystemSheet(open, {
    expect: expectSystemSheet,
    onAppState: (cb) => AppState.addEventListener('change', cb),
    isAndroid: Platform.OS === 'android',
  });
}

/** `Share.share`, through openSystemSheet. */
export function shareText(content: ShareContent, options?: ShareOptions) {
  return openSystemSheet(() => Share.share(content, options));
}
