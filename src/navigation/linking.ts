/**
 * Deep-link / universal-link map (app discoverability pass, 2026-09-05).
 *
 * ONE table shared by three surfaces:
 *   • the custom scheme `proaudio://…` (app.json `scheme`),
 *   • iOS Universal Links + Android App Links on proaudiotrainingacademy.com
 *     (app.json `ios.associatedDomains` / `android.intentFilters` — the
 *     website's AASA + assetlinks files complete the handshake, see
 *     docs/APE_WEBSITE_SEO_NOTES_2026_09_05.md),
 *   • the share URLs the app prints (glossary term shares, once the site has
 *     the pages).
 *
 * The pure path rules live in ./linkPaths.ts (tested); this file is only the
 * React Navigation wiring.
 *
 * Cold start: `initialRouteName: 'Splash'` keeps the boot screen UNDER the
 * linked screen, so session restore still runs; Splash already carries the
 * routes above it across its reset (push-tap lesson, 2026-08).
 */
import { Platform } from 'react-native';
import { CommonActions, getStateFromPath, type LinkingOptions } from '@react-navigation/native';
import { navigationRef } from './navigationRef';
import type { RootStackParamList } from './types';
import { websiteUrl } from '../features/commercial/brand';
import { APP_SCHEME, isAcceptedLink, LINK_HOSTS, slugify } from './linkPaths';

export {
  APP_SCHEME,
  glossaryTermSlug,
  isAcceptedLink,
  isClaimedPath,
  linkPath,
  parseLink,
  slugify,
  slugToQuery,
} from './linkPaths';

export const linking: LinkingOptions<RootStackParamList> = {
  // Native only: the browser harness (#<screen>preview hash routes) must keep
  // its address bar untouched, and the public web app is the Next.js site.
  enabled: Platform.OS !== 'web',
  prefixes: [`${APP_SCHEME}://`, ...LINK_HOSTS.map((h) => `https://${h}`)],
  // ONE gate for every incoming URL: parseable, a host we accept, and a path we
  // handle well. React Navigation's own prefix match is a plain string compare,
  // so `https://proaudiotrainingacademy.com@evil.example/tools` passes it —
  // isAcceptedLink re-checks the real authority. See linkPaths.ts.
  filter: isAcceptedLink,
  config: {
    initialRouteName: 'Splash',
    screens: {
      // The Home tab is the app's landing, `/topics/<slug>` opens the
      // Study tab's Dashboard fronted on that topic, and a bare `/topics`
      // opens the Dashboard.
      //
      // ⛔ `exact: true` IS WHAT MAKES THIS ABSOLUTE. React Navigation 7 strips
      // a leading `/` and joins a nested path onto its parents', so the old
      // `Dashboard: '/topics/:topicSlug'` actually answered to
      // `/get/topics/<slug>` — every real `/topics/<slug>` link (the URL
      // topicUrl() prints) resolved to nothing and the app stayed wherever it
      // was. Proven against the installed getStateFromPath, 2026-09-27.
      Main: {
        path: 'get',
        screens: {
          // `:topicSlug?` (owner-approved 2026-12-09): a bare `/topics` used to
          // match no screen and left the user on Home with no message; it now
          // opens the Study Dashboard itself, with no topic fronted.
          Study: { screens: { Dashboard: { path: 'topics/:topicSlug?', exact: true } } },
        },
      },
      // Measurement & Analysis
      ToolsHub: 'tools',
      MultiMeter: 'tools/multimeter',
      // `tools/hzcounter` (the tool's own key, claimed in linkPaths
      // TOOL_INFO_KEYS) goes straight to the live counter too, like
      // `tools/frequency-counter` — not to its ToolInfo page (owner ruling
      // 2026-12-02, toddler HOLD). The static alias outranks `tools/:toolKey`.
      FrequencyCounter: { path: 'tools/frequency-counter', alias: ['tools/hzcounter'] },
      ToolInfo: 'tools/:toolKey',
      // Audio Learning
      AudioLearning: 'learn',
      EarLab: 'labs',
      HarmonographLab: 'labs/harmonograph',
      HarmonicLab: 'labs/harmonic',
      OscillatorLab: 'labs/oscillator',
      NoiseLab: 'labs/noise',
      EqLab: 'labs/eq',
      CompressionLab: 'labs/compression',
      ReverbLab: 'labs/reverb',
      DelayLab: 'labs/delay',
      MicLab: 'labs/microphone',
      SpeakerLab: 'labs/speaker',
      TubeLab: 'labs/tubes',
      CalcLab: 'labs/calculator',
      DigitalLab: 'labs/digital',
      CymaticsLab: 'labs/cymatics',
      PreProdLab: 'labs/pre-production',
      PostProdLab: 'labs/post-production',
      ProductionStage: 'labs/production/:lab/:projectId/:stageId',
      ProductionActivity: 'labs/production/:lab/exercise/:activityId/:pathway',
      // Phase 3 (2026-09-17): the studios and modules are linkable too —
      // labs/cymatics/plate?preset=…, labs/cymatics/liquid, labs/cymatics/membrane,
      // labs/cymatics/module/harmony.
      CymaticsPlateStudio: 'labs/cymatics/plate',
      CymaticsLiquidStudio: 'labs/cymatics/liquid',
      CymaticsMembraneStudio: 'labs/cymatics/membrane',
      // Phase 4 (2026-09-17): the gallery (the art board is a mode inside it).
      CymaticsGallery: 'labs/cymatics/gallery',
      CymaticsModule: 'labs/cymatics/module/:id',
      CableInstallLab: 'labs/cable-installation',
      // Phase 6 step 1 (owner's go 2026-12-15, must-do D89): Grounding D12 and Safety S1 deep links.
      // Both sit BEFORE the labs/:id catch-all. The Labs-menu rows and credit are wired behind the hidden switch (safetyElectricalGate.ts).
      GroundingElectricalLab: 'labs/grounding-electrical',
      ElectronicsWorkbenchLab: 'labs/electronics-workbench',
      ProAudioSafetyLab: 'labs/pro-audio-safety',
      LabCategory: 'labs/:id', // unknown ids render the screen's own "not available" state
      // Glossary — the public browse path; works signed-in or anonymous.
      PublicGlossary: 'glossary/:query?',
      // Awards / community / careers
      Awards: 'awards/:category',
      // `directory/requests/<id>` — a tapped member alert (2026-10-04).
      AudioCommunityDirectory: 'directory/:tab?/:thread?',
      CareerFinder: 'careers',
    },
  },
};

/** Canonical HTTPS URL for a glossary term — the page the website will host
 *  and the line a term share will print once it exists. */
export function glossaryTermUrl(term: string): string {
  const slug = slugify(term);
  return slug ? `${websiteUrl()}/glossary/${slug}` : `${websiteUrl()}/glossary`;
}

/**
 * Navigate to an already-validated app PATH (no scheme, no host) using the very
 * same `config` the linking system uses, so there is exactly one URL→screen
 * table in the app. Used to resume a destination the user asked for before
 * being sent through sign-in — see navigation/pendingLink.ts.
 *
 * Returns false and does nothing if the path does not resolve or the navigator
 * is not ready; every caller must have a normal fallback, because landing
 * somewhere sensible always beats throwing.
 */
export function navigateToPath(path: string): boolean {
  try {
    if (!navigationRef.isReady()) return false;
    const state = getStateFromPath(path, linking.config);
    const route = state?.routes?.[state.routes.length - 1];
    if (!route) return false;
    // NAVIGATE, never reset. A reset would rebuild the stack from the linking
    // config, which declares `initialRouteName: 'Splash'` for cold starts —
    // Splash would remount underneath and its 2.5 s hand-off would then throw
    // the resumed destination away. Navigating puts the target on top of
    // whatever is already there, so Back still returns somewhere sensible.
    const [name, params] = toNavigateArgs(route);
    /**
     * ⛔ `{ pop: true }`, OR THIS PUSHES A SECOND BOTTOM-TAB SHELL.
     *
     * In React Navigation 7 a NAVIGATE that is not the currently focused route
     * and carries no `pop` falls through to appending a NEW route instance
     * (@react-navigation/routers 7.x StackRouter). Both `get` and
     * `/topics/:topicSlug` resolve to `Main`, so a deep link followed while a
     * root-level screen is on top stacked a second Home over the paywall:
     * Back from the "new" Home landed on the paywall, then on the old Home.
     *
     * App.tsx already passes `{ pop: true }` for exactly this reason and says
     * so; this path was written separately and never got it. Reached in
     * ordinary use — a free user taps a /topics/<slug> link, the topic is
     * locked, SEE PLANS, buys, and welcome() replays the pending link.
     *
     * The tuple form also drops the deprecation warning the object form logs.
     */
    navigationRef.dispatch(CommonActions.navigate(name, params, { pop: true }));
    return true;
  } catch {
    return false;
  }
}

/** Flatten a resolved route (possibly with nested navigator state) into the
 *  `navigate(name, { screen, params })` shape React Navigation expects. */
function toNavigateArgs(route: {
  name: string;
  params?: object;
  state?: { index?: number; routes: { name: string; params?: object; state?: unknown }[] };
}): [string, object | undefined] {
  const child = route.state?.routes?.[route.state.index ?? route.state.routes.length - 1];
  if (!child) return [route.name, route.params];
  const [screen, params] = toNavigateArgs(child as Parameters<typeof toNavigateArgs>[0]);
  return [route.name, { screen, params }];
}

/** Canonical HTTPS URL for a curriculum topic. */
export function topicUrl(topicName: string): string {
  const slug = slugify(topicName);
  return slug ? `${websiteUrl()}/topics/${slug}` : `${websiteUrl()}/topics`;
}
