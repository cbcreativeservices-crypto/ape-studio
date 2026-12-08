/**
 * AudioOutputRow — the Profile-screen control for the global audio-output mute
 * (owner request 2026-07-25). Placed directly below <LowLightRow/>.
 *
 *  • MUTED (default): a status line ("AUDIO OUTPUT · MUTED") plus the 5-second
 *    HoldToActivate button — holding the full 5s enables output.
 *  • ON: an "AUDIO OUTPUT · ON" row that taps to mute again, with a hint that it
 *    names only the auto-mutes that really apply (audioOnHint in
 *    leaveAppMute.ts: 20 min untouched unless bypassed, leaving the app when
 *    that setting is on, and always an app restart).
 *
 * Styling follows features/settings/LowLightLayer.tsx so it sits consistently in
 * the Profile row stack.
 *
 * ── THE FIRST-USE SAFETY GATE APPLIES HERE TOO (fixed 2026-09-17) ────────────
 *
 * This row used to call `enableAudioOutput()` directly, which meant the Profile
 * screen was a way to turn sound on WITHOUT ever seeing the Sound Safety
 * Warning — defeating the entire point of a mandatory first-use gate. Found by
 * clicking through the app; no test or typecheck could see it, because the call
 * is perfectly valid code.
 *
 * It now asks the gate. On a first use the gate raises the safety warning and
 * then its own 5-second hold, so the hold here becomes the user's INTENT to
 * enable rather than the enabling itself. Once acknowledged, the gate's fast
 * path enables immediately and the extra step is invisible.
 */
import { useSyncExternalStore } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { HoldToActivate } from '../../components/HoldToActivate';
import { colors, fonts } from '../../theme/tokens';
import { useAudioOutputGate } from './AudioOutputGate';
import {
  IDLE_MS,
  enableAudioOutput,
  isIdleBypass,
  noteAudioActivity,
  useAudioOutputEnabled,
} from './audioOutputStore';
import { audioOnHint, muteOnLeaveEnabled, subscribeMuteOnLeave } from './leaveAppMute';
import { isAcknowledged, markSoundAsk } from './soundSafetyAck';
import { panicMuteAudio } from './panicMute';

// Idle auto-mute window in minutes, derived from the store constant so this hint
// can never drift from the real timer (matches AudioOutputGate.tsx's copy).
const IDLE_MIN = Math.round(IDLE_MS / 60000);

// ON state reads RED (owner request 2026-07-25) — a live "audio output is armed"
// warning colour, matching the global red screen border.
const RED = '#e0342f';

export function AudioOutputRow() {
  const { requestAudioOutput } = useAudioOutputGate();
  const on = useAudioOutputEnabled();
  // Follows Settings › "Mute audio when I leave the app" live, so the hint
  // below only names auto-mutes that really happen (rulings 2026-12-02).
  const muteOnLeaveOn = useSyncExternalStore(subscribeMuteOnLeave, muteOnLeaveEnabled, muteOnLeaveEnabled);

  if (on) {
    return (
      <Pressable
        // panicMuteAudio, not disableAudioOutput (bug pass 3, 2026-09-30):
        // the gate's red card promises this row mutes IMMEDIATELY, but the
        // flag alone left a native tone (generator / binaural / modular) or
        // speech sounding in any screen not listening for the gate.
        onPress={() => panicMuteAudio()}
        accessibilityRole="switch"
        accessibilityState={{ checked: true }}
        aria-checked={true}
        accessibilityLabel="Audio output is on. Shake the phone to mute immediately, or tap here to mute."
        style={[styles.row, styles.rowOn]}
      >
        <View style={[styles.dot, styles.dotOn]} />
        <View style={{ flex: 1 }}>
          <Text style={[styles.label, styles.labelOn]}>AUDIO OUTPUT · ON</Text>
          {/* Shake-to-mute is the immediate panic gesture (owner 2026-08-01) —
              users already know to return here to switch it off. */}
          <Text style={styles.hint}>
            {audioOnHint({ muteOnLeaveOn, idleBypass: isIdleBypass(), idleMin: IDLE_MIN })}
          </Text>
        </View>
        <View style={[styles.track, styles.trackOn]}>
          <View style={[styles.thumb, styles.thumbOn]} />
        </View>
      </Pressable>
    );
  }

  return (
    <View style={styles.mutedWrap}>
      <View style={styles.statusRow}>
        <View style={styles.dot} />
        <Text style={styles.label}>AUDIO OUTPUT · MUTED</Text>
      </View>
      <Text style={styles.mutedHint}>
        The app is silent by default. Hold to allow sound (playback, tone generator, spoken terms).
      </Text>
      <HoldToActivate
        label="HOLD 5s TO TURN ON AUDIO OUTPUT"
        onComplete={() => {
          // Warning already accepted: THIS was the deliberate 5-second hold, so
          // enable now. Asking the gate here raised its explain → hold popups on
          // top — a SECOND five-second hold for the same intent, not the
          // "invisible" step promised above (bug hunt 2026-09-30, pass 1).
          if (isAcknowledged()) {
            enableAudioOutput();
            noteAudioActivity();
            return;
          }
          // Through the gate, never around it — the gate owns the first-use
          // safety warning, and it is the only thing entitled to enable sound.
          // This 5-second hold is the DELIBERATE "turn sound on" act: it still
          // asks after a KEEP SOUND OFF earlier this session (owner 2026-11-14,
          // "Once per session (Recommended)"; since 2026-12-08 a ▶ asks again too, and only
          // a lab's arrival stays quiet: sound is always reachable).
          markSoundAsk('deliberate');
          void requestAudioOutput().then((ok) => {
            if (ok) noteAudioActivity();
          });
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // Shared "muted" container (matches the LowLight row surface).
  mutedWrap: {
    borderRadius: 12,
    backgroundColor: '#141414',
    borderWidth: 1,
    borderColor: '#262626',
    paddingVertical: 11,
    paddingHorizontal: 14,
    gap: 9,
  },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  mutedHint: { fontFamily: fonts.barlowRegular, fontSize: 12, lineHeight: 16, color: colors.textMuted },

  // ON row — a tappable switch row, green when active.
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: '#141414',
    borderWidth: 1,
    borderColor: '#262626',
  },
  rowOn: { backgroundColor: '#1f0d0d', borderColor: 'rgba(224,52,47,.6)' },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#555' },
  dotOn: { backgroundColor: RED },
  label: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.4, color: '#8a8c90' },
  labelOn: { color: RED },
  hint: { fontFamily: fonts.barlowRegular, fontSize: 11.5, lineHeight: 15, color: colors.textMuted, marginTop: 2 },
  track: {
    width: 34,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#2a2a2a',
    borderWidth: 1,
    borderColor: '#3a3a3a',
    padding: 2,
    justifyContent: 'center',
  },
  trackOn: { backgroundColor: '#30120f', borderColor: RED, alignItems: 'flex-end' },
  thumb: { width: 12, height: 12, borderRadius: 6, backgroundColor: '#777' },
  thumbOn: { backgroundColor: RED },
});
