/**
 * PermissionPrompt + usePermissionFlow — the reusable PRE-PERMISSION popup
 * (owner 2026-07-29). Before the OS dialog we show a short explainer of WHY a
 * capability is needed; the user can Allow, decline (Not now), and — the owner
 * ask — tick "Remember my choice" so future uses skip straight to the OS
 * request (which the OS itself only prompts for once). The box remembers
 * EITHER answer: ticked + NOT NOW stores 'never', so the label says "Remember
 * my choice", not "Always allow" (owner rulings 2026-12-02, account).
 *
 * The actual OS request is injected by the caller (`osRequest`) so this file
 * stays free of the native permission libs (which may be absent until the new
 * build): camera → ape-optical, location → expo-location, photo →
 * expo-image-picker. All are behind optional-require gates upstream.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Modal } from '../../components/DimModal';
import { colors, fonts } from '../../theme/tokens';
import { getAskMode, setAskMode, type CapabilityKey } from './permissionStore';

export type PermissionCopy = {
  title: string;
  /** Why we need it — plain language, honest about what we do and don't do. */
  body: string;
  /** e.g. 'ALLOW CAMERA'. */
  allowLabel: string;
};

const COPY: Record<CapabilityKey, PermissionCopy> = {
  camera: {
    title: 'Use the camera to measure light?',
    body:
      'The Light-Pulse frequency counter watches how bright the camera image is, ' +
      'over time, to estimate how fast a light flashes. No photo or video is saved, ' +
      'and nothing leaves your device — only the overall brightness is measured.',
    allowLabel: 'ALLOW CAMERA',
  },
  location: {
    title: 'Tag this snapshot with your location?',
    body:
      'A measurement snapshot can record where you took it (GPS), which is handy for ' +
      'venue and field documentation. It is optional, stored only in your device’s ' +
      'measurement library, and never shared automatically.',
    allowLabel: 'ALLOW LOCATION',
  },
  mic: {
    title: 'Use the microphone to measure sound?',
    body:
      'The live measurement tools read the microphone to show level, spectrum and pitch ' +
      'in real time. Audio is analyzed on your device and immediately discarded — nothing ' +
      'is recorded, stored, or uploaded. The microphone runs only while a live tool or voice search is in use.',
    allowLabel: 'ALLOW MICROPHONE',
  },
  photo: {
    title: 'Add a photo of the room?',
    body:
      'A snapshot can include one photo of the space — useful when documenting a ' +
      'system tuning or a classroom exercise. The photo is stored with the snapshot ' +
      'on your device and never uploaded automatically.',
    allowLabel: 'OPEN CAMERA',
  },
  // Member-to-member alerts (owner 2026-10-04). Asked only when the person
  // switches "Alert me on this phone" on in Settings — never at launch.
  notifications: {
    title: 'Get alerts for messages and requests?',
    body:
      'We’ll let you know when another member messages you or asks to contact you. ' +
      'An alert shows their name and “sent you a message” — not what they wrote, unless ' +
      'you choose that in Settings. Your phone will ask you next.',
    allowLabel: 'ALLOW ALERTS',
  },
};

/** Result of a permission flow: 'granted' proceeds, anything else stops. */
export type FlowResult = 'granted' | 'denied' | 'blocked' | 'cancelled';

/**
 * usePermissionFlow — returns { request, promptProps }. Render
 * <PermissionPrompt {...promptProps} /> once in the screen; call request()
 * when the user triggers the feature. `osRequest` performs the real OS ask and
 * resolves to whether it was granted.
 */
export function usePermissionFlow(cap: CapabilityKey, osRequest: () => Promise<'granted' | 'denied' | 'blocked'>) {
  const [visible, setVisible] = useState(false);
  const [always, setAlways] = useState(false);
  /**
   * The open request's resolver, in a REF (evening hunt 1, 2026-10-02). It was
   * state, so two taps on ALLOW in one frame both read the same resolver and
   * ran the OS request twice — on Android the second request queues behind
   * the first, so a person who declined the system dialog was shown it a
   * second time, and declining twice is what Android 11+ counts as "never ask
   * again". Claimed synchronously: the first tap takes it, the second finds
   * nothing.
   */
  const pendingRef = useRef<((r: FlowResult) => void) | null>(null);
  /**
   * The screen closing with the explainer up (toddler 2026-12-02, P1 F1): the
   * caller's `await request()` never got an answer — whatever it held (a busy
   * flag, a spinner) stayed held. Leaving is "not now": answer 'cancelled'.
   * A request whose ask-mode read lands after the screen has gone is answered
   * the same way instead of opening a popup on nothing.
   */
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      const resolve = pendingRef.current;
      pendingRef.current = null;
      resolve?.('cancelled');
    };
  }, []);

  const runOs = useCallback(
    async (resolve: (r: FlowResult) => void) => {
      try {
        const r = await osRequest();
        resolve(r === 'granted' ? 'granted' : r);
      } catch {
        resolve('denied');
      }
    },
    [osRequest],
  );

  const request = useCallback((): Promise<FlowResult> => {
    return new Promise<FlowResult>(async (resolve) => {
      const mode = await getAskMode(cap);
      if (mode === 'never') {
        resolve('blocked'); // user chose don't-ask; caller points to Settings
        return;
      }
      if (mode === 'always') {
        void runOs(resolve); // skip our explainer, go straight to the OS
        return;
      }
      if (!mountedRef.current) {
        resolve('cancelled');
        return;
      }
      setAlways(false);
      // A request still open (the feature tapped twice) is answered, never
      // left hanging for a caller that awaits it.
      pendingRef.current?.('cancelled');
      pendingRef.current = resolve;
      setVisible(true);
    });
  }, [cap, runOs]);

  const onAllow = useCallback(async () => {
    const resolve = pendingRef.current;
    pendingRef.current = null;
    setVisible(false);
    if (!resolve) return; // already answered (a second tap)
    // ⚡ The OS ask does not wait on the disk write (perf hunt 2026-10-03):
    // setAskMode records the choice in its in-memory cache synchronously
    // (every later read sees it at once) and never rejects, so the storage
    // write finishes beside the system dialog / mic start instead of in
    // front of it.
    void runOs(resolve);
    if (always) await setAskMode(cap, 'always');
  }, [always, cap, runOs]);

  const onDecline = useCallback(async () => {
    const resolve = pendingRef.current;
    pendingRef.current = null;
    setVisible(false);
    if (!resolve) return; // already answered (a second tap)
    // "don't ask again" while declining — the caller hears 'cancelled' at
    // once; the write (cache set synchronously, never rejects) finishes after.
    resolve('cancelled');
    if (always) await setAskMode(cap, 'never');
  }, [always, cap]);

  const promptProps = useMemo(
    () => ({ cap, visible, always, onToggleAlways: () => setAlways((a) => !a), onAllow, onDecline }),
    [cap, visible, always, onAllow, onDecline],
  );

  return { request, promptProps };
}

export function PermissionPrompt({
  cap,
  visible,
  always,
  onToggleAlways,
  onAllow,
  onDecline,
}: {
  cap: CapabilityKey;
  visible: boolean;
  always: boolean;
  onToggleAlways: () => void;
  onAllow: () => void;
  onDecline: () => void;
}) {
  const copy = COPY[cap];
  return (
    <Modal accessibilityViewIsModal transparent visible={visible} animationType="fade" statusBarTranslucent onRequestClose={onDecline}>
      <View style={styles.scrim}>
        <View style={styles.card}>
          <Text style={styles.title}>{copy.title}</Text>
          <Text style={styles.body}>{copy.body}</Text>
          <Pressable style={styles.remember} onPress={onToggleAlways} accessibilityRole="checkbox" accessibilityState={{ checked: always }} aria-checked={always}>
            <View style={[styles.box, always && styles.boxOn]}>{always ? <Text style={styles.check}>✓</Text> : null}</View>
            <Text style={styles.rememberText}>Remember my choice</Text>
          </Pressable>
          <View style={styles.row}>
            <Pressable style={[styles.btn, styles.btnGhost]} onPress={onDecline} accessibilityRole="button" accessibilityLabel="Not now">
              <Text style={styles.btnGhostText}>NOT NOW</Text>
            </Pressable>
            <Pressable style={[styles.btn, styles.btnAllow]} onPress={onAllow} accessibilityRole="button" accessibilityLabel={copy.allowLabel}>
              <Text style={styles.btnAllowText}>{copy.allowLabel}</Text>
            </Pressable>
          </View>
          <Text style={styles.foot}>
            You’re always in control — change this any time in your device Settings, or reset these
            prompts in the app’s Settings.
          </Text>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  card: { width: '100%', maxWidth: 420, borderRadius: 14, borderWidth: 1, borderColor: '#2c2c33', backgroundColor: '#131316', padding: 18, gap: 12 },
  title: { fontFamily: fonts.oswaldSemiBold, fontSize: 17, letterSpacing: 0.4, color: colors.textPrimary },
  body: { fontFamily: fonts.barlowRegular, fontSize: 14, lineHeight: 20, color: colors.textSecondary },
  remember: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4 },
  box: { width: 20, height: 20, borderRadius: 4, borderWidth: 1.5, borderColor: '#3a3a44', alignItems: 'center', justifyContent: 'center' },
  boxOn: { borderColor: colors.amber, backgroundColor: 'rgba(255,198,77,.15)' },
  check: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, color: colors.amber, marginTop: -1 },
  rememberText: { fontFamily: fonts.barlowMedium, fontSize: 13.5, color: colors.textSecondary, flexShrink: 1 },
  row: { flexDirection: 'row', gap: 10, marginTop: 2 },
  btn: { flex: 1, borderRadius: 9, paddingVertical: 12, alignItems: 'center' },
  btnGhost: { borderWidth: 1, borderColor: '#2c2c33', backgroundColor: '#17171c' },
  btnGhostText: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1, color: colors.textSecondary },
  btnAllow: { backgroundColor: '#1a1409', borderWidth: 1, borderColor: 'rgba(255,198,77,.65)' },
  btnAllowText: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1, color: colors.amber },
  foot: { fontFamily: fonts.barlowRegular, fontSize: 11.5, lineHeight: 16, color: colors.textSub },
});
