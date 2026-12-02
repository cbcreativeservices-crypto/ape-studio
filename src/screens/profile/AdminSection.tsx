/**
 * The admin entry point on the Profile screen.
 *
 * Renders NOTHING for everyone who is not an admin — the same rule
 * EmployerSection follows, and for the same reason: a learner should never
 * scroll past a panel that will never apply to them.
 *
 * ⚠️ THIS IS NOT A SECURITY BOUNDARY, and must not be mistaken for one.
 * `is_admin()` is asked here only to decide whether to draw a row. Every RPC
 * behind the screen re-checks it in the database and refuses with "not
 * permitted" — verified by calling them as `authenticated`. If this component
 * were bypassed entirely, the screen would render and then show nothing but
 * refusals.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { colors, fonts } from '../../theme/tokens';
import { amIAdminRead } from '../../features/employer/api';
import { supabase } from '../../lib/supabase';
import { safeSessionResult } from '../../lib/getSessionSafe';
import type { RootStackParamList } from '../../navigation/types';

/** The signed-in account, read locally. `undefined` = the read stalled
 *  (unknown, never evidence of a change); `null` = nobody signed in. */
async function sessionUid(): Promise<string | null | undefined> {
  try {
    const { result, timedOut } = await safeSessionResult(supabase.auth.getSession(), 'adminSection');
    return timedOut ? undefined : result.data.session?.user?.id ?? null;
  } catch {
    return undefined;
  }
}

export function AdminSection() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [isAdmin, setIsAdmin] = useState(false);

  /**
   * ASK AGAIN AFTER A FAILED READ (toddler P1, 2026-12-01). This asked once,
   * at mount, and Profile is a TAB that stays mounted: an admin who opened the
   * app offline lost the ADMIN rows until the app was killed. A failed read
   * now re-asks when Profile is focused again; a clean answer never does.
   * Newest read wins, and nothing lands after unmount.
   *
   * KEYED ON THE ACCOUNT (toddler P2, 2026-12-02): a clean answer is kept
   * only for the account it was asked for. If Profile is still mounted when a
   * different account is signed in, the old admin rows are hidden and the
   * question is asked again for the new account. A stalled session read is
   * never taken as a change.
   */
  const ticket = useRef(0);
  const failed = useRef(true);
  const askedFor = useRef<string | null | undefined>(undefined);
  const ask = useCallback(() => {
    const mine = ++ticket.current;
    void (async () => {
      const uid = await sessionUid();
      const v = await amIAdminRead();
      if (mine !== ticket.current) return;
      failed.current = v === null;
      if (v !== null) setIsAdmin(v);
      // An answer for an account we could not name is asked again next focus.
      if (uid === undefined) failed.current = true;
      else if (v !== null) askedFor.current = uid;
    })();
  }, []);
  useEffect(() => () => void ++ticket.current, []);
  useFocusEffect(
    useCallback(() => {
      if (failed.current) ask();
      else {
        const mine = ticket.current;
        void sessionUid().then((uid) => {
          if (mine !== ticket.current || uid === undefined || uid === askedFor.current) return;
          setIsAdmin(false);
          ask();
        });
      }
    }, [ask]),
  );

  if (!isAdmin) return null;

  return (
    <View style={s.wrap}>
      <Text style={s.kicker}>ADMIN</Text>
      <Pressable
        onPress={() => navigation.navigate('EmployerAdmin')}
        style={s.row}
        accessibilityRole="button"
        accessibilityLabel="Open the employer review queue"
      >
        <View style={{ flex: 1 }}>
          <Text style={s.title}>Employer review</Text>
          <Text style={s.sub}>Applications awaiting a decision, and verified employers</Text>
        </View>
        <Text style={s.chev}>›</Text>
      </Pressable>

      <Pressable
        onPress={() => navigation.navigate('ReportsAdmin')}
        style={s.row}
        accessibilityRole="button"
        accessibilityLabel="Open the abuse report queue"
      >
        <View style={{ flex: 1 }}>
          <Text style={s.title}>Abuse reports</Text>
          <Text style={s.sub}>Reports awaiting a decision, and account standing</Text>
        </View>
        <Text style={s.chev}>›</Text>
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { marginTop: 18, gap: 6 },
  kicker: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 1.3, color: colors.textMuted },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: colors.hairline,
    borderRadius: 11,
    backgroundColor: '#101013',
    paddingHorizontal: 14,
    paddingVertical: 13,
    minHeight: 56,
  },
  title: { fontFamily: fonts.oswaldSemiBold, fontSize: 15.5, color: colors.textPrimary },
  sub: { fontFamily: fonts.barlowRegular, fontSize: 12.5, color: colors.textSub, marginTop: 2 },
  chev: { fontFamily: fonts.oswaldSemiBold, fontSize: 22, color: colors.amber },
});
