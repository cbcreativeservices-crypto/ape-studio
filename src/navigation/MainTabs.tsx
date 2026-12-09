/**
 * MainTabs — bottom tab shell (Home / Study / Achievements / Profile) using the
 * custom studio TabBar. Default tab = Study (Dashboard) per the seed brief nav
 * map. The Achievements tab is labeled PROGRESS; its icon is static art and
 * shows no user data (see NavIcon).
 */
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { CommonActions } from '@react-navigation/native';
import { ScreenErrorBoundary } from '../components/ScreenErrorBoundary';
import { CircleMenu } from '../components/nav/CircleMenu';
import { StudyStack } from './StudyStack';
import { CourseSelectionScreen } from '../screens/courses/CourseSelectionScreen';
import type { MainTabParamList } from './types';
import { lazyScreen, TAB_HOME, tabBackRouter } from './lazyScreen';

import { withTabEdgeSwipeBack } from './TabEdgeSwipeBack';
const Tab = createBottomTabNavigator<MainTabParamList>();

// Lazy tabs (perf decision B, 2026-10-04): Home is the first paint and Study
// holds the Dashboard, so both stay imported (the Dashboard SCREEN itself loads
// lazily inside StudyStack since 2026-12-09). Achievements and Profile load the
// first time their tab is opened. One cached component each — see lazyScreen.ts.
/* eslint-disable @typescript-eslint/no-var-requires */
const LazyTab = {
  Achievements: lazyScreen(() => require('./AchievementsStack').AchievementsStack),
  // iPhone edge swipe-back to the previous tab / Home (owner 2026-10-25) — see TabEdgeSwipeBack.
  Profile: lazyScreen(() => withTabEdgeSwipeBack(require('../screens/profile/ProfileScreen').ProfileScreen)),
} as const;

/**
 * Guarded replacement for `popToTopOnBlur` (owner 2026-08-13). The built-in
 * option dispatches POP_TO_TOP on EVERY blur — including when the tab's nested
 * stack is already at its root (or not yet mounted), which logs the dev warning
 * "The action 'POP_TO_TOP' was not handled by any navigator." Here we reset the
 * nested stack to its root ONLY when it exists AND is off-root — the same
 * guarded shape the TabBar uses on press — so no POP_TO_TOP ever fires at a
 * single-route/unmounted stack. Still invisible: the reset lands while the tab
 * is already blurred, so returning shows the root.
 */
function resetToRootOnBlur(root: string) {
  return ({ navigation, route }: { navigation: any; route: { key: string } }) => ({
    blur: () => {
      const tabState = navigation.getState?.();
      // A blur caused by a ROOT-stack push over MainTabs (AwardProgress, Trophy,
      // Results…) while this tab is STILL the selected tab must NOT reset the
      // nested stack — otherwise Back from that root screen lands on the tab's
      // root instead of the screen the user left (Bug+Hater night A1-01). Only
      // a real tab switch (this tab no longer selected) resets.
      if (tabState?.routes?.[tabState.index]?.key === route.key) return;
      const self = tabState?.routes?.find((r: { key: string }) => r.key === route.key);
      const nested = self?.state;
      if (
        nested?.key &&
        Array.isArray(nested.routes) &&
        (nested.index !== 0 || nested.routes[0]?.name !== root)
      ) {
        navigation.dispatch({
          ...CommonActions.reset({ index: 0, routes: [{ name: root }] }),
          target: nested.key,
        });
      }
    },
  });
}

export function MainTabs() {
  return (
    <Tab.Navigator
      // Booth 2026-07-07: the app opens on Course Selection (glossary-first
      // carousel with persisted position), not the Dashboard.
      initialRouteName="Home"
      // ANDROID BACK BETWEEN TABS (owner bug 2026-10-14, Pixel: "back jumps
      // straight to Home"). The tab default is 'firstRoute' — BACK from any tab
      // with nothing left in its own stack landed on Home. 'history' retraces
      // the tabs actually visited; tabBackRouter keeps Home the root (arriving
      // on Home clears the history, so BACK on Home leaves the app) and sends a
      // tab with nothing behind it Home first. See tabBackRouter in src/navigation/lazyScreen.ts.
      backBehavior="history"
      UNSTABLE_router={tabBackRouter(TAB_HOME)}
      // Transition standard (owner 2026-08-16): bottom-nav destination ⇄
      // destination = FADE-THROUGH (~200ms) — content fades, the TabBar stays
      // stationary. No zoom/bounce/shift.
      screenOptions={{
        headerShown: false,
        animation: 'fade',
        transitionSpec: { animation: 'timing', config: { duration: 200 } },
      }}
      tabBar={(props) => <CircleMenu {...props} />}
      // Per-screen error containment (2026-09-11). A tab scene that throws is
      // contained INSIDE the scene, so the TabBar stays on screen and the other
      // tabs keep their state — the user can simply switch tabs. Lazy tab
      // mounting is unaffected: this only wraps a scene that is actually being
      // rendered. The two stack tabs also carry their own inner boundaries;
      // the innermost one catches first, so this is the backstop for the
      // navigator itself.
      screenLayout={({ children, navigation, route }) => (
        <ScreenErrorBoundary navigation={navigation} routeName={route.name}>
          {children}
        </ScreenErrorBoundary>
      )}
    >
      <Tab.Screen name="Home" component={CourseSelectionScreen} />
      {/* Reset-to-root-on-blur (Booth 2026-07-10, STUDY-tab regression #5):
          leaving a stack-backed tab returns it to its root. GUARDED manual
          version (owner 2026-08-13) — the built-in popToTopOnBlur logged
          "POP_TO_TOP was not handled by any navigator" when the stack was
          already at its root; resetToRootOnBlur only acts when off-root. */}
      <Tab.Screen name="Study" component={StudyStack} listeners={resetToRootOnBlur('Dashboard')} />
      <Tab.Screen
        name="Achievements"
        getComponent={LazyTab.Achievements}
        listeners={resetToRootOnBlur('AchievementsHome')}
      />
      <Tab.Screen name="Profile" getComponent={LazyTab.Profile} />
    </Tab.Navigator>
  );
}
