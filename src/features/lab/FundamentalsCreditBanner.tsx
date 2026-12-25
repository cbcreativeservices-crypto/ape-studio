/**
 * FundamentalsCreditBanner — Dashboard notice shown once the learner has
 * completed every Audio Fundamentals lab (R6c). Renders NOTHING until the
 * server has confirmed audio_fundamentals_complete (persisted, survives relaunch,
 * cleared on account switch), so it never over-promises credit that isn't earned.
 */
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../../theme/tokens';
import { supabase } from '../../lib/supabase';
import { myUserId } from '../account/myUserRow';
import { restoreAfCredit, useAudioFundamentalsComplete } from './labCompletion';

/**
 * THE SAVED CREDIT (Comp A, 2026-12-02): brings the banner back on a new
 * phone or after a reinstall. Lives here, not in labCompletion.ts or a module
 * of its own, because both would add to the app-start graph (perfStartTrim);
 * everything it uses is already there.
 *
 * The saved credit is the learner's own `student_achievement_progress` row
 * for the Audio Fundamentals Lab topic (v3 gs3081). `status = 'complete'`
 * means earned, and that status never goes back. mark_lab_complete's
 * `audio_fundamentals_complete` is NOT used for this: it re-checks the labs
 * every call and answers false once a lab is added after the credit was
 * earned. The query names its owner (test/progressReadIsScoped).
 */
export const AF_CREDIT_ACHIEVEMENT_ID = 'acc16ff3-2dfe-4646-8516-14d0636d9c86';

/** true = earned, false = not earned, null = could not read. */
export async function readAfCreditEarned(): Promise<boolean | null> {
  const userId = await myUserId();
  if (!userId) return null;
  const { data, error } = await supabase
    .from('student_achievement_progress')
    .select('status')
    .eq('user_id', userId)
    .eq('achievement_id', AF_CREDIT_ACHIEVEMENT_ID)
    .limit(1);
  if (error || !Array.isArray(data)) return null;
  return (data as { status?: unknown }[]).some((r) => r?.status === 'complete');
}

export function FundamentalsCreditBanner() {
  const earned = useAudioFundamentalsComplete();
  // A new phone / reinstall: bring the banner back from the saved credit
  // (once per account; the store only ever turns it on). Comp A 2026-12-02.
  useEffect(() => {
    if (!earned) void restoreAfCredit(readAfCreditEarned);
  }, [earned]);
  if (!earned) return null;
  return (
    <View
      style={styles.banner}
      accessibilityRole="summary"
      accessibilityLabel="Audio Fundamentals credit earned"
    >
      <Text style={styles.check}>✓</Text>
      <View style={{ flex: 1 }}>
        <Text style={styles.title}>AUDIO FUNDAMENTALS CREDIT EARNED</Text>
        <Text style={styles.body}>
          You’ve completed every Audio Fundamentals lab — that requirement is now met for your
          certificates and programs.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(55,224,95,.5)',
    backgroundColor: '#0c1a10',
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginTop: 4,
  },
  check: { fontFamily: fonts.oswaldSemiBold, fontSize: 22, color: colors.green },
  title: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, letterSpacing: 1, color: colors.green },
  body: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17, color: colors.textSecondary, marginTop: 2 },
});
