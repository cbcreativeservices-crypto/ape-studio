/**
 * CalcWorkspaceScreen — renders ONE calculator workspace (owner spec
 * 2026-07-29): function picker ("What are you trying to determine?"),
 * unit-aware inputs with feasibility warnings, live results with unit cycling
 * and significant-figure control, worked steps, formula, why-it-matters,
 * practical example, common mistakes, standards honesty block, glossary
 * terms, OS share sheet, and the Calculation Chain (SEND → / USE).
 */
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BACK_HIT_SLOP } from '../../../components/backHitSlop';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { afterDialogCloses, confirmDialog, notify } from '../../../lib/confirm';
import { LinearGradient } from 'expo-linear-gradient';
import { KeyboardAwareScrollView } from '../../../features/keyboard/keyboardControllerSafe';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BACK_GLYPH_MAX_SCALE, colors, fonts } from '../../../theme/tokens';
import type { RootStackParamList } from '../../../navigation/types';
import { ShareIcon } from '../../../components/ShareIcon';
import { AccuracyNote } from '../../../components/AccuracyNote';
import { costsACalculation, refusalRows, type CalcValues, type FieldDef, type OutputVal, type Workspace } from './calcTypes';
import { aliasUnitFits, chainFits, fmtCarried, outputUnits, unitsFor, usedValueOnCycle, type UsedValue } from './calcUnits';
import { getWorkspace } from './registry';
import { setChainValue, useChainValue } from './chainStore';
import { useCalcSectionOpen } from './calcPrefs';
// Shared field row + compute path (Phase 3, owner 2026-08-06) — the SAME
// implementation the workflow runner uses. One panel, no fork.
import { FieldRow, buildValues, defaultUnitIdx, formatOutput, runCompute } from './calcPanel';
import { fitValue } from '../../../theme/legibility';
import { buildReportFromCalc, reportToText } from './calcReport';
import { GlossaryTermPopup } from '../../../features/glossary/GlossaryTermPopup';
import { FormulaKeyPopup } from './FormulaKeyPopup';
import { useEntitlement } from '../../../features/commercial/EntitlementProvider';
import { useSamplingActive } from '../../../features/intro/onboardingSampling';
import { CALC_WEEKLY_LIMIT, consumeCalc, getCalcStatus, type CalcMeterMode, type CalcUsage } from '../../../features/lab/calcUsage';
import { useGuestWording, useUpsellAllowed } from '../../../features/commercial/useTier';
import { calcAllowanceAction, calcGuestUsedUpPanel, calcHalfwayBody, calcLastOneBody, calcLimitReachedBody } from './calcAllowanceCopy';
// Tablet (owner 2026-09-29): a page of rows/cards - capped at the card column
// and centred instead of stretching rows 990 pt wide. No-op on a phone.
import { cardColumn } from '../../../theme/readingColumn';
import { safeGoBack } from '../../../lib/safeGoBack';
import { shareText as shareTextSheet } from '../../../lib/shareSheet';
// Screen Guide (2026-10-31): the header ⓘ "this screen, explained", built for
// THIS calculator and calculation (calcScreenGuides.ts); the ✓ VERIFIED chip
// stays (calculators keep AccuracyNote variant "calc") and the key sits beside it.
import { ScreenGuideHintAnchor, ScreenGuideHost, ScreenGuideKey, useGuideRegion } from '../../../features/lab/screenGuide';
import { calcSendReach, calcSendTarget, calcWorkspaceGuide, calcWorkspaceGuideTitle, type CalcGuideExample } from './calcScreenGuides';
import { useCalcIntroHold } from './calcIntroHold';

const SIGS = [3, 4, 5] as const;

export function CalcWorkspaceScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'CalcWorkspace'>>();
  // The calculator paints first, then its first-visit intro card (calcIntroHold.ts).
  const introHold = useCalcIntroHold(navigation);
  // The pinned stage's result body scrolls inside a capped height: with a long
  // table (a noise-dose schedule, a note table) or WORKED STEPS open it grew
  // without bound, squeezed the input well below to nothing and pushed SHARE /
  // the bezel off a 360×640 screen with no way to scroll to them.
  const { height: winH } = useWindowDimensions();
  const stageBodyMax = Math.max(160, Math.round(winH * 0.4));
  const ws: Workspace | undefined = getWorkspace(route.params.id);
  const chain = useChainValue();

  // Glossary term popup (owner 2026-08-07) — tapping an "IN THE GLOSSARY" chip
  // shows the definition in-place; the Modal keeps this screen mounted, so the
  // user returns to their exact inputs/scroll on close.
  const [popupTerm, setPopupTerm] = useState<string | null>(null);

  // REVEAL THE INPUTS ON FOCUS. Calc rack (owner 2026-08-23): the ANSWER is now
  // a pinned display above the scroll, and the inputs are the FIRST content in
  // the well — so on focus we bring the well to its TOP (y 0), which lands the
  // "INPUTS" heading + the first field's LABEL just below the pinned stage,
  // never scrolled up UNDER it. (The old behavior scrolled to the input panel's
  // measured y, written for the pre-rack layout where a function picker sat
  // above the inputs; that over-scroll tucked the focused field + its label
  // behind the stage — the reported "covered input" bug.) On builds with the
  // native keyboard controller, KeyboardAwareScrollView still lifts a lower
  // field above the keyboard from here; on the plain-ScrollView fallback the
  // inputs at least start visible.
  const scrollRef = useRef<ScrollView | null>(null);
  const pinInputs = useCallback(() => {
    // Wait for the keyboard to start animating in, or the scroll gets clipped
    // to the pre-keyboard content height on Android.
    setTimeout(() => scrollRef.current?.scrollTo({ y: 0, animated: true }), 60);
  }, []);
  // Opened on a named calculator (CA-04: a start-here job opens its FIRST
  // step's calculator, owner 2026-11-15 "build waves 1 thru 3"); else the first.
  const [fnIdx, setFnIdx] = useState(() => {
    const i = route.params.fn ? (getWorkspace(route.params.id)?.functions.findIndex((f) => f.key === route.params.fn) ?? -1) : -1;
    return i >= 0 ? i : 0;
  });
  const [raw, setRaw] = useState<Record<string, string>>({});
  const [unitIdx, setUnitIdx] = useState<Record<string, number>>({});
  // What ⤵ USE wrote into each input (rulings fix 2026-12-02, toddler H5): a
  // used 10 m turned into 10 ft when the unit chip was cycled, because only
  // the digits were kept. The runner converts a carried value; so does USE now.
  // Refs mirror the two maps so the unit handler (FieldRow's memo keeps an
  // older closure) always reads what is on screen.
  const usedRef = useRef<Record<string, UsedValue>>({});
  const rawRef = useRef(raw);
  rawRef.current = raw;
  const unitIdxRef = useRef(unitIdx);
  unitIdxRef.current = unitIdx;
  const [outUnit, setOutUnit] = useState<Record<string, number>>({});
  const [sig, setSig] = useState<number>(4);
  const [stepsOpen, setStepsOpen] = useState(false);
  // Per-formula key popup (owner 2026-08-13) — the purple key opens THIS formula's
  // own explanation, not the whole symbol key.
  const [keyOpen, setKeyOpen] = useState(false);
  // Stable handlers for the memoised lower body (perf hunt 2026-10-03).
  const onPickFn = useCallback((i: number) => {
    setFnIdx(i);
    setStepsOpen(false);
  }, []);
  const onOpenKey = useCallback(() => setKeyOpen(true), []);
  // Persisted collapse state for the bottom explanation sections (owner 2026-08-05).
  const { open: secOpen, toggle: toggleSec } = useCalcSectionOpen();
  // Once the user starts entering values, hide the intro copy to free the upper
  // screen for inputs (owner 2026-08-05).
  const started = Object.values(raw).some((v) => (v ?? '').trim() !== '');

  // Derivations run UNCONDITIONALLY (hooks must never sit behind an early
  // return — owner 2026-08-05 stability fix; the previous order put a useMemo
  // after `if (!ws) return`, a Rules-of-Hooks violation that could wedge the
  // screen). The "not available" fallback renders below, after every hook.
  const fn = ws ? ws.functions[Math.min(fnIdx, ws.functions.length - 1)] : null;

  // Stable field list — recomputes only when the workspace/function changes, so
  // typing doesn't rebuild it (and the values memo below stays cheap).
  const fields = useMemo<FieldDef[]>(() => {
    if (!ws || !fn) return [];
    return fn.inputs.map((k) => ws.fields.find((f) => f.key === k)).filter((f): f is FieldDef => !!f);
  }, [ws, fn]);

  // Assemble base-unit values (shared path); null until every input parses.
  const values: CalcValues | null = useMemo(() => buildValues(fields, raw, unitIdx), [fields, raw, unitIdx]);
  // The boxes still empty, by name (beginner audit 2026-11-14: Loudspeaker SPL
  // with four of five boxes typed showed no answer and named no missing box;
  // the gray example in the fifth looked like a value).
  const stillNeeded = values ? [] : fields.filter((f) => !(raw[f.key] ?? '').trim()).map((f) => f.name);

  // Compute once per (function, values) — NOT on every keystroke's re-render.
  const { outputs, steps, table, computeError, negativeField, inputError, refused } = useMemo(() => runCompute(fn, values, fields), [fn, values, fields]);
  // SEND → only beside an answer some input can take (D41 follow-up J5a):
  // after the meaning tags, 27 answers have no taker anywhere, and a SEND →
  // there led to a chain banner promising a ⤵ USE that no input ever offered.
  // Same rule as the guide's TRY THIS line (calcSendTarget). Keyed by label —
  // an answer's meaning never depends on the numbers typed.
  const sendTakers = useMemo(() => {
    const m = new Map<string, boolean>();
    if (!ws || !fn) return m;
    for (const o of outputs) {
      if ('value' in o && !m.has(o.label)) m.set(o.label, calcSendTarget(ws, fn, o.label, o.quantity, o.meaning, o.unit) !== null);
    }
    return m;
  }, [ws, fn, outputs]);

  // Screen Guide: its TRY THIS numbers are what THIS screen prints when every
  // input holds its grey example value (the placeholder) — the same
  // buildValues / runCompute / formatOutput as the answer above, at the
  // starting 4 SIG FIGS. Only the guide reads it; nothing on screen changes.
  const guideExample = useMemo<CalcGuideExample | null>(() => {
    if (!fn) return null;
    const exRaw: Record<string, string> = {};
    for (const f of fields) exRaw[f.key] = f.placeholder ?? '';
    const r = runCompute(fn, buildValues(fields, exRaw, {}), fields);
    if (r.computeError || r.refused) return null;
    const o = r.outputs.find((x): x is Extract<OutputVal, { value: number }> => 'value' in x && Number.isFinite(x.value));
    if (!o) return null;
    const at4 = formatOutput(o, 4, 0);
    const next = formatOutput(o, 4, 1);
    const at5 = formatOutput(o, 5, 0);
    const at5Next = formatOutput(o, 5, 1);
    const sendable = o.chainable !== false;
    return {
      label: o.label,
      at4,
      at5,
      next: next === at4 ? null : next,
      at5Next: at5Next === at5 ? null : at5Next,
      sendable,
      sendTo: ws && sendable ? calcSendTarget(ws, fn, o.label, o.quantity, o.meaning, o.unit) : null,
      steps: r.steps.length > 0,
      sendAny: ws ? calcSendReach(ws, fn, r.outputs) : null,
    };
  }, [ws, fn, fields]);
  // The pinned answer stage is this screen's display: the guide's reading
  // steps keep it bright and sit below it.
  const stageRef = useRef<View | null>(null);
  useGuideRegion('display', stageRef);
  // This page has no bezel strip and no dock. Pushed over a lab page (a
  // Sound Systems page's Σ calculator link), that page's Rack Unit stays
  // mounted underneath with its 'readouts' and 'dock' registered: these
  // never-attached refs sit on top of them, so the guide measures nothing
  // there instead of the covered page's strip and dock.
  const noReadoutsRef = useRef<View | null>(null);
  const noDockRef = useRef<View | null>(null);
  useGuideRegion('readouts', noReadoutsRef);
  useGuideRegion('dock', noDockRef);

  // ---- Capped-calc gate (owner 2026-08-13): FREE/LAPSED accounts get 5
  // calculation OUTPUTS per rolling week (server-enforced via calc_consume;
  // allowance set to 5 by the owner 2026-09-01, see calcUsage.CALC_WEEKLY_LIMIT).
  // Academy is unlimited. A KNOWN guest gets the same weekly allowance, counted
  // on the device (owner 2026-11-23, below). The result is hidden behind a
  // CALCULATE button so there is one countable trigger per calculation.
  const { entitlement, resolved, tierKnown, tierReadFailed } = useEntitlement();
  // During the first-run onboarding demo the calc is a canned "looks real"
  // landing focused on UX, not the upsell (owner 2026-09-07): no sign-in gate
  // and no weekly-cap prompt — the answer just computes locally. Real gating
  // returns the moment onboarding ends. Both hooks run every render.
  const onboardingSampling = useSamplingActive();
  // ⛔ A KNOWN GUEST IS METERED, NOT WALLED (owner 2026-11-23: "in the
  // calculator the guest user does get an allowance per week of use"). Until
  // then a guest read "Create a free account (or sign in) to run calculations"
  // over a SIGN IN button and got no calculation at all. Now a guest gets
  // CALC_WEEKLY_LIMIT a week on the DEVICE (calcUsage mode 'local', no RPC —
  // the glossary's guest rule), behind the same CALCULATE button; the sign-in
  // button is offered once that week is used up.
  // The condition is the old wall's, unchanged:
  // `resolved` REQUIRED (entitlement roll-out 2026-09-11): the provider boots at
  // 'anonymous', so without it every user — signed-in members included — was
  // treated as a guest until the server read landed.
  // `tierKnown` REQUIRED too (hunt 4, 2026-10-03): `resolved` flips even when
  // the read FAILED, so a SIGNED-IN learner (a member included) whose read
  // failed with no remembered tier still read 'anonymous'. A real guest's tier
  // is always known (no session = a definitive answer). Never treat an UNKNOWN
  // session as a guest: that learner keeps "Checking…" / the not-confirmed
  // words below (tierPending).
  const guestMetered = resolved && tierKnown && entitlement === 'anonymous' && !onboardingSampling;
  const capped = ((entitlement === 'free' || entitlement === 'lapsed') && !onboardingSampling) || guestMetered;
  // A guest has no account to count against: the device keeps the count.
  const meterMode: CalcMeterMode = guestMetered ? 'local' : 'server';
  // Words only (house helpers): guest wording for a KNOWN guest, membership
  // copy only where an upsell is allowed (never a member, never unknown).
  const guestWording = useGuestWording().guest;
  const upsell = useUpsellAllowed();
  const allowanceReader = useMemo(() => ({ guest: guestWording && guestMetered, upsell }), [guestWording, guestMetered, upsell]);
  // The guide's CALCULATE lines are for capped readers only (members never
  // read weekly-allowance copy).
  const guide = useMemo(() => (ws && fn ? calcWorkspaceGuide(ws, fn, guideExample, capped) : null), [ws, fn, guideExample, capped]);
  // ⛔ HOLD THE ANSWER UNTIL THE TIER IS KNOWN (bug pass 2026-10-01). `capped`
  // is false before the entitlement read lands (the provider boots at
  // 'anonymous'), so a FREE account on a slow connection read every answer it
  // typed — uncounted — until the read arrived. `resolved` always flips (the
  // provider bounds its first attempt), so this never hangs. The unconfirmed
  // case above holds here too; once the provider gives up (`tierReadFailed`,
  // owner ruling 2026-10-03) it says so instead of "Checking…".
  const tierUnconfirmed = resolved && !tierKnown && entitlement === 'anonymous';
  const tierPending = (!resolved || tierUnconfirmed) && !onboardingSampling;
  const [usage, setUsage] = useState<CalcUsage | null>(null);
  // EVERY input set already paid for on this screen, not just the last one
  // (bug pass 2026-10-01): with one remembered signature, A → B → back to A
  // spent a second weekly credit to re-reveal an answer already shown.
  const [consumedSigs, setConsumedSigs] = useState<ReadonlySet<string>>(() => new Set());
  const [consuming, setConsuming] = useState(false);
  // Synchronous guard (QA night 2026-09-01): two same-tick taps both passed
  // the async state check and spent two weekly credits.
  const consumingRef = useRef(false);
  // Set once a CALCULATE has answered, so a slower boot-time status read can't
  // land afterwards and roll the "# / N" counter back to the older count.
  const usageFromConsumeRef = useRef(false);
  // False once the screen is gone (night bug pass 2, 2026-10-01): consumeCalc
  // can take up to its 8 s deadline, and a user who tapped CALCULATE and then
  // backed out got "Weekly limit reached" / the halfway notice popping up over
  // whatever screen they had moved on to.
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);
  // Signature of the current calculation: function + THIS function's entered
  // values + input units. Editing any of its inputs re-arms the CALCULATE
  // button; the SAME inputs show the already-revealed answer for free.
  // Scoped to the function's own fields (bug pass 2026-10-01): the whole `raw`
  // map used to be signed, so typing into ANOTHER function's field and coming
  // back re-locked an unchanged answer and charged for it again.
  const inputSig = useMemo(
    () => JSON.stringify({ f: fn?.key ?? '', v: fields.map((fd) => [fd.key, raw[fd.key] ?? '', unitIdx[fd.key] ?? defaultUnitIdx(fd)]) }),
    [fn, fields, raw, unitIdx],
  );
  // Load the current week's usage once for the "# / N" counter — again when
  // the meter changes hands (owner 2026-11-23: a guest who signs in on top of
  // this screen moves from the device count to the account's), so the
  // counter never shows the other meter's number.
  const meterSeenRef = useRef(meterMode);
  useEffect(() => {
    if (!capped) return;
    if (meterSeenRef.current !== meterMode) {
      meterSeenRef.current = meterMode;
      usageFromConsumeRef.current = false;
      setUsage(null);
    }
    let alive = true;
    getCalcStatus(meterMode).then((u) => {
      if (alive && !usageFromConsumeRef.current) setUsage(u);
    });
    return () => {
      alive = false;
    };
  }, [capped, meterMode]);

  if (!ws || !fn) {
    return (
      <View style={[styles.root, { paddingTop: insets.top + 10 }]}>
        <View style={styles.header}>
          <Pressable onPress={() => safeGoBack(navigation)} hitSlop={BACK_HIT_SLOP} accessibilityRole="button" accessibilityLabel="Back">
            <Text style={styles.back} maxFontSizeMultiplier={BACK_GLYPH_MAX_SCALE}>‹</Text>
          </Pressable>
        </View>
        <Text style={styles.body}>This calculator can’t be opened. Go back and pick another one.</Text>
      </View>
    );
  }

  // For capped users the answer is shown only after CALCULATE consumed a credit
  // for THIS exact input set; uncapped users always see the live answer.
  const resultUnlocked = !capped || consumedSigs.has(inputSig);
  // The used-up guest state (owner 2026-11-23): guest WORDING only for a KNOWN
  // guest (useGuestWording, via allowanceReader), and only once the device
  // count says the week is spent.
  const guestUsedUp = allowanceReader.guest && !!usage && usage.used >= usage.limit;
  const counterText =
    // SHOWN EVEN WHEN THE SERVER IS UNREACHABLE (2026-09-18). The counter used
    // to disappear on `unavailable`, which is precisely what made the offline
    // bypass discoverable: the limit visibly stopped existing. There is now a
    // device-local window behind that case, so the number is real — it is just
    // provisional until the server confirms it.
    capped && usage ? `${usage.used} / ${usage.limit} free calculations this week` : null;

  const runCappedCalc = async () => {
    // A refusal or an error is never charged (owner 2026-10-03, "do 1").
    if (!values || !costsACalculation({ computeError, refused }) || consuming || consumingRef.current || consumedSigs.has(inputSig)) return;
    consumingRef.current = true;
    setConsuming(true);
    // ⛔ try/finally, not a bare sequence (2026-09-23 hunt). consumeCalc is now
    // bounded and swallows its own failures, but the button is
    // `disabled={consuming}` and reads "CALCULATING…" — so ANY future path that
    // throws between these two lines would disable the control for the life of
    // the screen, with the answer already computed and sitting there. The flag
    // must be cleared by the language, not by reaching the next statement.
    let u: Awaited<ReturnType<typeof consumeCalc>>;
    try {
      u = await consumeCalc(meterMode);
    } finally {
      consumingRef.current = false;
      setConsuming(false);
    }
    if (!mountedRef.current) return;
    usageFromConsumeRef.current = true;
    setUsage(u);
    // ⚠️ NO LONGER SHORT-CIRCUITS ON `unavailable` (2026-09-18).
    //
    // This returned early whenever the server could not be reached, revealing
    // the result without spending anything. Calculators compute LOCALLY — the
    // RPC is only the meter — so a free account in aeroplane mode had unlimited
    // calculations across all 53 workspaces, permanently, by flipping a switch
    // on the home screen.
    //
    // `consumeCalc` now falls back to a device-local rolling week (the pattern
    // glossaryCap.ts already uses for guests), so `allowed` is meaningful even
    // when `unavailable` is true. The check below is therefore the ONLY gate,
    // and it applies in both cases.
    const seePlans = afterDialogCloses(() => (navigation as unknown as { navigate: (r: string) => void }).navigate('Paywall'));
    // A KNOWN guest's way forward is to sign in (owner 2026-11-23); a free
    // account's is membership. The words come from calcAllowanceCopy, decided
    // by useGuestWording / useUpsellAllowed above.
    const signIn = afterDialogCloses(() => (navigation as unknown as { navigate: (r: string) => void }).navigate('Auth'));
    const action = calcAllowanceAction(allowanceReader);
    const limitDialog = (body: string, cancelText: string) => {
      if (action === 'signIn') confirmDialog('Weekly limit reached', body, 'Sign in', signIn, { cancelText });
      else if (action === 'membership') confirmDialog('Weekly limit reached', body, 'See membership', seePlans, { cancelText });
      else notify('Weekly limit reached', body);
    };
    if (!u.allowed) {
      limitDialog(calcLimitReachedBody(u.limit, allowanceReader), 'Not now');
      return; // do NOT reveal
    }
    setConsumedSigs((s) => new Set(s).add(inputSig)); // reveal this result
    // Halfway nudge scales with the allowance (owner set it to 5 on
    // 2026-09-01): a hardcoded "5" would have collided with the last-one
    // dialog. Fires strictly BEFORE the last credit.
    const halfway = Math.max(1, Math.ceil(u.limit / 2));
    if (u.used === halfway && u.used < u.limit) {
      notify('Heads up — weekly limit', calcHalfwayBody(u.used, u.limit, allowanceReader));
    } else if (u.used >= u.limit) {
      limitDialog(calcLastOneBody(u.limit, allowanceReader), 'OK');
    }
  };

  const shareResult = () => {
    if (!values) return;
    const inputsForReport = fields.map((f) => {
      const units = unitsFor(f.quantity, f.unitIds);
      const u = units[(unitIdx[f.key] ?? defaultUnitIdx(f)) % Math.max(1, units.length)];
      return { label: f.name, value: raw[f.key] ?? '', unit: u?.label || undefined };
    });
    const resultsForReport = outputs.map((o) =>
      'value' in o
        ? { label: o.label, formattedValue: formatOut(o, 0), isText: false }
        : { label: o.label, formattedValue: o.text, isText: true },
    );
    const report = buildReportFromCalc({
      workspaceName: ws.name,
      functionName: fn.name,
      reportPrefix: ws.reportPrefix,
      primaryResultLabel: fn.primaryResultLabel,
      refused,
      inputs: inputsForReport,
      results: resultsForReport,
      // fn.note + the workspace standards/honesty block; buildReportFromCalc
      // routes any safety/limitation wording into WARNINGS automatically.
      notes: [fn.note, ws.warnings].filter((x): x is string => !!x),
      createdAtISO: new Date().toISOString(),
    });
    shareTextSheet({ message: reportToText(report) }).catch(() => {});
  };

  function formatOut(o: Extract<OutputVal, { value: number }>, extraIdx: number): string {
    return formatOutput(o, sig, (outUnit[o.label] ?? 0) + extraIdx);
  }

  return (
    <View style={[styles.root, { paddingTop: insets.top + 10 }]}>
      <ScreenGuideHost resetKey={ws.id} hold={introHold}>
      <ScreenGuideHintAnchor>
      <View style={styles.header}>
        <Pressable onPress={() => safeGoBack(navigation)} hitSlop={BACK_HIT_SLOP} accessibilityRole="button" accessibilityLabel="Back">
          <Text style={styles.back} maxFontSizeMultiplier={BACK_GLYPH_MAX_SCALE}>‹</Text>
        </Pressable>
        <View style={{ flexShrink: 1, flexGrow: 1 }}>
          <Text style={styles.title}>{ws.name.toUpperCase()}</Text>
          <Text style={styles.subtitle}>{ws.tagline}</Text>
        </View>
        <AccuracyNote compact variant="calc" detail={ws.accuracyDetail} />
        {guide ? <ScreenGuideKey title={calcWorkspaceGuideTitle(ws)} guide={guide} /> : null}
      </View>
      </ScreenGuideHintAnchor>

      {/* ── PINNED RESULT STAGE (calc rack, owner 2026-08-23) ────────────────
          The answer IS the instrument's display: a recessed graphite frame +
          smoked glass, pinned above the scroll so it never leaves the screen
          while you work the inputs below and updates live as you type. Bezel
          under the glass: function · sig-figs (tap-cycles) · formula key. */}
      <View style={styles.stageWrap} ref={stageRef} collapsable={false}>
        <LinearGradient colors={['#5a5d64', '#3a3c42', '#232429']} locations={[0, 0.42, 1]} style={styles.stageOuter}>
          <View style={styles.stageGlass}>
            <LinearGradient
              pointerEvents="none"
              colors={['rgba(255,255,255,0.09)', 'rgba(255,255,255,0.01)', 'rgba(0,0,0,0.16)']}
              locations={[0, 0.42, 1]}
              style={StyleSheet.absoluteFill}
            />
            <Text style={styles.resultEyebrow}>
              {/* dB-family tokens keep their casing — "DBV FROM VOLTAGE" reads
                  as a typo in the lab that teaches the difference. */}
              YOUR ANSWER — {fn.name.toUpperCase().replace(/\bMV\/PA\b/g, 'mV/Pa').replace(/\bDBV\/PA\b/g, 'dBV/Pa').replace(/\bDBFS\b/g, 'dBFS').replace(/\bDBU\b/g, 'dBu').replace(/\bDBV\b/g, 'dBV').replace(/\bDB\b/g, 'dB')}
            </Text>
            {counterText ? <Text style={styles.usageCounter}>{counterText}</Text> : null}
            <ScrollView style={{ maxHeight: stageBodyMax }} nestedScrollEnabled keyboardShouldPersistTaps="handled">
            {/* No sign-in wall before the first calculation (owner 2026-11-23):
                a KNOWN guest takes the capped path below, and the SIGN IN /
                CREATE ACCOUNT button waits for the end of the guest's week. */}
            {!values ? (
              <Text style={styles.resultPlaceholder}>
                {stillNeeded.length > 0 && stillNeeded.length < fields.length
                  ? `Still needed: ${stillNeeded.join(', ')}. The gray numbers are examples — type a value into every box.`
                  : stillNeeded.length === 0
                    ? 'A value below can’t be read as a number. Check what you typed.'
                    : 'Your answer appears here. Fill in the values below to calculate (the gray numbers are examples).'}
              </Text>
            ) : computeError ? (
              // BEFORE the capped gate (bug pass 2026-09-30): a free account
              // spent one of its weekly calculations to be told "can’t be
              // negative" / "no valid result". An error reveals no answer, so
              // it costs nothing.
              <Text style={styles.warnText}>
                {negativeField
                  ? `⚠ ${negativeField} can’t be negative — enter a positive value.`
                  : inputError
                    ? `⚠ ${inputError}`
                    : '⚠ These values don’t produce a valid result — check for zeros or reversed inputs.'}
              </Text>
            ) : refused && (capped || tierPending) ? (
              // A REFUSAL costs nothing either (owner 2026-10-03, "do 1"): "not
              // a compressor ratio", "not a reflection" reveal no answer, so a
              // capped account (or one whose tier is still unknown) reads the
              // refusal's own words without spending a calculation — and ONLY
              // those words: a supporting figure beside them (a cable's
              // resistance, a port's acoustic length) is not shown, so a
              // refusal never leaks a number for free. Members see the whole
              // result below.
              <View style={{ gap: 8 }}>
                {refusalRows(outputs).map((o, oi) => (
                  <Text key={`${o.label}#${oi}`} style={styles.resultNote}>
                    <Text style={styles.resultLabel}>{o.label}  </Text>
                    {o.text}
                  </Text>
                ))}
              </View>
            ) : tierPending ? (
              <Text style={styles.resultPlaceholder}>
                {tierReadFailed && tierUnconfirmed
                  ? 'Couldn’t confirm your membership on this device. Check your connection and reopen the app.'
                  : 'Checking your account…'}
              </Text>
            ) : capped && !resultUnlocked ? (
              <View style={{ gap: 8 }}>
                <Pressable
                  style={styles.calcBtn}
                  onPress={runCappedCalc}
                  disabled={consuming}
                  accessibilityRole="button"
                  accessibilityLabel="Calculate — uses one of your free weekly calculations"
                >
                  <Text style={styles.calcBtnText}>{consuming ? 'CALCULATING…' : 'CALCULATE'}</Text>
                </Pressable>
                {guestUsedUp ? (
                  // A KNOWN guest's week is used up (owner 2026-11-23): the
                  // answer stays held, and the ways forward are the weekly
                  // reset or an account — the green button the old wall had.
                  <>
                    <Text style={styles.resultPlaceholder}>{calcGuestUsedUpPanel(usage?.limit ?? CALC_WEEKLY_LIMIT)}</Text>
                    <Pressable
                      style={[styles.calcBtn, styles.signInBtn]}
                      onPress={() => (navigation as unknown as { navigate: (r: string) => void }).navigate('Auth')}
                      accessibilityRole="button"
                      accessibilityLabel="Sign in or create a free account"
                    >
                      <Text style={styles.calcBtnText}>SIGN IN / CREATE ACCOUNT</Text>
                    </Pressable>
                  </>
                ) : (
                  <Text style={styles.resultPlaceholder}>
                    Tap CALCULATE to reveal the answer — this uses one of your {usage?.limit ?? CALC_WEEKLY_LIMIT} free calculations this week.
                  </Text>
                )}
              </View>
            ) : (
              <View style={{ gap: 8 }}>
                {outputs.map((o, oi) =>
                  'value' in o ? (
                    // Key by label+index (QA night 2026-09-01): duplicate
                    // labels (e.g. two NEAR-COINCIDENT notes) collided.
                    <View key={`${o.label}#${oi}`} style={styles.resultRow}>
                      <Text style={styles.resultLabel}>{o.label}</Text>
                      <View style={styles.resultRight}>
                        {/* Only a value with another unit to show is a control: a
                            one-unit value (dB, °, ×, samples) has nothing to change. */}
                        {outputUnits(o.quantity, o.unit).length > 1 ? (
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={`${o.label} ${formatOut(o, 0)} — tap to change the display unit`}
                            hitSlop={{ top: 8, bottom: 8 }}
                            style={styles.resultValueWrap}
                            onPress={() => setOutUnit((m) => ({ ...m, [o.label]: (m[o.label] ?? 0) + 1 }))}
                          >
                            <Text style={styles.resultValue} {...fitValue(19)}>{formatOut(o, 0)} ⇄</Text>
                          </Pressable>
                        ) : (
                          <Text style={[styles.resultValue, styles.resultValueWrap]} {...fitValue(19)}>{formatOut(o, 0)}</Text>
                        )}
                        {sendTakers.get(o.label) && o.chainable !== false && Number.isFinite(o.value) && !refused ? (
                          <Pressable accessibilityRole="button"
                            hitSlop={{ top: 9, bottom: 9 }}
                            style={styles.sendBtn}
                            onPress={() => setChainValue({ label: o.label, quantity: o.quantity, meaning: o.meaning, unit: o.unit, baseValue: o.value, fromWorkspace: ws.name })}
                          >
                            <Text style={styles.sendText}>SEND →</Text>
                          </Pressable>
                        ) : null}
                      </View>
                    </View>
                  ) : (
                    <Text key={`${o.label}#${oi}`} style={styles.resultNote}>
                      <Text style={styles.resultLabel}>{o.label}  </Text>
                      {o.text}
                    </Text>
                  ),
                )}
                {table ? (
                  <View style={styles.table}>
                    {table.title ? <Text style={styles.eyebrow}>{table.title}</Text> : null}
                    <View style={styles.tr}>
                      {table.cols.map((c) => (
                        <Text key={c} style={[styles.td, styles.th]}>{c}</Text>
                      ))}
                    </View>
                    {table.rows.map((r, i) => (
                      <View key={i} style={styles.tr}>
                        {r.map((c, j) => (
                          <Text key={j} style={styles.td}>{c}</Text>
                        ))}
                      </View>
                    ))}
                  </View>
                ) : null}
                {steps.length ? (
                  <Pressable accessibilityRole="button" onPress={() => setStepsOpen((s) => !s)}>
                    <Text style={styles.stepsToggle}>{stepsOpen ? '▾ WORKED STEPS' : '▸ WORKED STEPS'}</Text>
                  </Pressable>
                ) : null}
                {stepsOpen
                  ? steps.map((s, i) => (
                      <Text key={i} style={styles.stepText}>
                        {i + 1}. {s}
                      </Text>
                    ))
                  : null}
                <Pressable
                  style={styles.shareBtn}
                  onPress={shareResult}
                  accessibilityRole="button"
                  accessibilityLabel="Share or copy result"
                >
                  <ShareIcon size={16} color={colors.green} />
                  <Text style={styles.shareText}>SHARE / COPY RESULT</Text>
                </Pressable>
              </View>
            )}
            </ScrollView>
          </View>
          {/* Bezel readouts under the glass. */}
          <View style={styles.bezel}>
            <View style={[styles.bcell, styles.bcellWide]}>
              <Text style={styles.bcellK}>FUNCTION</Text>
              <Text style={styles.bcellV} numberOfLines={1}>{fn.name}</Text>
            </View>
            <Pressable
              style={styles.bcell}
              onPress={() => setSig((s) => SIGS[(SIGS.indexOf(s as (typeof SIGS)[number]) + 1) % SIGS.length])}
              accessibilityRole="button"
              accessibilityLabel={`Significant figures: ${sig}. Tap to change.`}
            >
              <Text style={styles.bcellK}>SIG FIGS</Text>
              <Text style={styles.bcellV}>{sig} ▸</Text>
            </Pressable>
            <Pressable
              style={styles.bcell}
              onPress={() => setKeyOpen(true)}
              accessibilityRole="button"
              accessibilityLabel="Formula key — what this formula and its symbols mean"
            >
              <Text style={styles.bcellK}>FORMULA</Text>
              <Text style={styles.bcellVKey}>π KEY</Text>
            </Pressable>
          </View>
        </LinearGradient>
      </View>

      <KeyboardAwareScrollView
        ref={scrollRef}
        contentContainerStyle={[styles.scroll, cardColumn, { paddingBottom: 34 + insets.bottom }]}
        keyboardShouldPersistTaps="handled"
        bottomOffset={24}
      >
        {/* Intro copy — hidden once the user begins entering values (owner
            2026-08-05: frees the upper screen for inputs). */}
        {!started ? <Text style={styles.body}>{ws.intro}</Text> : null}

        {/* INPUTS — the controls, at the TOP of the well so they stay visible
            above the keyboard with the pinned answer above them (calc rack). */}
        <View style={styles.panel}>
          <Text style={styles.eyebrowTight}>INPUTS</Text>
          {fields.map((f) => {
            const units = unitsFor(f.quantity, f.unitIds);
            // Unit-aware, not kind-only (bug pass 2): a kg/m² never fills a µF,
            // a dBV never fills a dBu. Meaning-aware too (D41): a voltage drop
            // never fills a supply voltage.
            // …and a dB SPL never fills a dBA-only input (F2, 2026-11-28).
            const canChain = chain && chainFits(chain.label, chain.quantity, f, chain.meaning) && aliasUnitFits(chain.unit, f);
            // Chain USE rides the shared FieldRow's footer slot. Only rendered
            // while a chain value is armed (footer stays undefined otherwise so
            // the row's memo keeps skipping re-renders).
            const footer = canChain ? (
              <Pressable
                style={styles.chainUse}
                onPress={() => {
                  const curIdx = unitIdx[f.key] ?? defaultUnitIdx(f);
                  const u = units[curIdx % units.length];
                  const text = fmtCarried(u.fromBase(chain.baseValue), f.quantity);
                  usedRef.current[f.key] = { raw: text, unitIdx: curIdx, baseValue: chain.baseValue };
                  setRaw((r) => ({ ...r, [f.key]: text }));
                }}
                accessibilityRole="button"
                accessibilityLabel={`Use ${chain.label} from the calculation chain`}
              >
                <Text style={styles.chainUseText}>⤵ USE {chain.label}</Text>
              </Pressable>
            ) : undefined;
            return (
              <FieldRow
                key={f.key}
                field={f}
                raw={raw[f.key] ?? ''}
                unitIdx={unitIdx[f.key] ?? defaultUnitIdx(f)}
                onText={(t) => setRaw((r) => ({ ...r, [f.key]: t }))}
                onCycleUnit={() => {
                  const curIdx = unitIdxRef.current[f.key] ?? defaultUnitIdx(f);
                  const nextIdx = (curIdx + 1) % units.length;
                  const used = usedRef.current[f.key];
                  // A USE'd value is converted exactly; typed digits stay digits.
                  const text = usedValueOnCycle(used, rawRef.current[f.key] ?? '', curIdx, units[nextIdx], f.quantity);
                  if (text !== null && used) {
                    usedRef.current[f.key] = { ...used, raw: text, unitIdx: nextIdx };
                    setRaw((r) => ({ ...r, [f.key]: text }));
                  }
                  setUnitIdx((u) => ({ ...u, [f.key]: nextIdx }));
                }}
                onFocus={pinInputs}
                footer={footer}
              />
            );
          })}
        </View>

        {/* Everything below the inputs — the function picker, the formula,
            the explanations and the glossary chips — is one memoised block
            (perf hunt 2026-10-03): none of it depends on what is typed, yet
            every keystroke re-rendered all of it with the answer. */}
        <WorkspaceLowerBody
          ws={ws}
          fn={fn}
          fnIdx={fnIdx}
          onPickFn={onPickFn}
          onOpenKey={onOpenKey}
          chain={chain}
          secOpen={secOpen}
          toggleSec={toggleSec}
          onTerm={setPopupTerm}
        />
      </KeyboardAwareScrollView>
      <GlossaryTermPopup termName={popupTerm} onClose={() => setPopupTerm(null)} />
      <FormulaKeyPopup
        fn={keyOpen ? fn : null}
        fields={ws?.fields ?? []}
        workspaceName={ws?.name}
        onClose={() => setKeyOpen(false)}
        onOpenFullKey={() => {
          setKeyOpen(false);
          navigation.navigate('CalcSymbolsKey');
        }}
      />
      </ScreenGuideHost>
    </View>
  );
}

/** The part of a calculator below its inputs (perf hunt 2026-10-03): the
 *  function picker, formula line, chain banner, WHY / EXAMPLE / MISTAKES,
 *  warnings and glossary chips. Memoised — every prop is stable while the
 *  learner types, so a keystroke re-renders the inputs and the answer only. */
const WorkspaceLowerBody = memo(function WorkspaceLowerBody({
  ws,
  fn,
  fnIdx,
  onPickFn,
  onOpenKey,
  chain,
  secOpen,
  toggleSec,
  onTerm,
}: {
  ws: Workspace;
  fn: Workspace['functions'][number];
  fnIdx: number;
  onPickFn: (i: number) => void;
  onOpenKey: () => void;
  chain: ReturnType<typeof useChainValue>;
  secOpen: ReturnType<typeof useCalcSectionOpen>['open'];
  toggleSec: ReturnType<typeof useCalcSectionOpen>['toggle'];
  onTerm: (term: string) => void;
}) {
  return (
    <>
      {/* Function picker — pick WHAT you're solving for. Below the inputs so
          the default function's inputs + the pinned answer lead (owner
          2026-08-23 calc rack); switching re-shapes the inputs above. */}
      <View style={styles.fnPicker}>
        <Text style={styles.eyebrowTight}>WHAT ARE YOU CALCULATING?</Text>
        <View style={styles.fnList}>
          {ws.functions.map((f, i) => {
            const sel = i === fnIdx;
            return (
              <Pressable
                key={f.key}
                style={[styles.fnOption, sel && styles.fnOptionSel]}
                onPress={() => onPickFn(i)}
                accessibilityRole="radio"
                // `checked`, not `selected`: role="radio" takes aria-checked,
                // so every calculator function announced as an unchecked
                // radio and the user could not tell which one was active.
                accessibilityState={{ checked: sel }}
                aria-checked={sel}
                accessibilityLabel={f.name}
              >
                <View style={[styles.fnRadio, sel && styles.fnRadioSel]}>
                  {sel ? <View style={styles.fnRadioDot} /> : null}
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[styles.fnOptName, sel && styles.fnOptNameSel]}>{f.name}</Text>
                  <Text style={styles.fnOptFormula} numberOfLines={1}>{f.formula}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.formulaRow}>
        <Text style={styles.formula}>FORMULA   {fn.formula}</Text>
        {/* Opens THIS formula's own key popup — formula, plain-English reading,
            what it calculates + its elements, and only the symbols it uses
            (owner 2026-08-13). The full symbol key is one tap further in. */}
        <Pressable
          onPress={onOpenKey}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Formula key — what this formula and its symbols mean"
        >
          <Text style={styles.formulaKey}>π KEY</Text>
        </Pressable>
      </View>
      {fn.note ? <Text style={styles.caption}>{fn.note}</Text> : null}
      {chain ? (
        <View style={styles.chainRow}>
          <Text style={[styles.chainBanner, { flex: 1 }]}>
            CHAIN: {chain.label} from {chain.fromWorkspace} is ready — tap USE under any matching input.
          </Text>
          <Pressable onPress={() => setChainValue(null)} hitSlop={8} accessibilityRole="button" accessibilityLabel="Clear the calculation chain">
            <Text style={styles.chainClear}>✕ CLEAR</Text>
          </Pressable>
        </View>
      ) : null}

      {/* Explanation sections — collapsible, default open, remembered per user
          (owner 2026-08-05). Tap a heading to collapse/expand. */}
      <Pressable onPress={() => toggleSec('why')} accessibilityRole="button" accessibilityState={{ expanded: secOpen.why }} aria-expanded={secOpen.why} accessibilityLabel="Why this matters">
        <Text style={styles.eyebrow}>{secOpen.why ? '▾' : '▸'} WHY THIS MATTERS</Text>
      </Pressable>
      {secOpen.why ? <Text style={styles.body}>{ws.whyItMatters}</Text> : null}

      <Pressable onPress={() => toggleSec('example')} accessibilityRole="button" accessibilityState={{ expanded: secOpen.example }} aria-expanded={secOpen.example} accessibilityLabel="Practical example">
        <Text style={styles.eyebrow}>{secOpen.example ? '▾' : '▸'} PRACTICAL EXAMPLE</Text>
      </Pressable>
      {secOpen.example ? <Text style={styles.body}>{ws.example}</Text> : null}

      <Pressable onPress={() => toggleSec('mistakes')} accessibilityRole="button" accessibilityState={{ expanded: secOpen.mistakes }} aria-expanded={secOpen.mistakes} accessibilityLabel="Common mistakes">
        <Text style={styles.eyebrow}>{secOpen.mistakes ? '▾' : '▸'} COMMON MISTAKES</Text>
      </Pressable>
      {secOpen.mistakes
        ? ws.mistakes.map((m, i) => (
            <Text key={i} style={styles.mistake}>• {m}</Text>
          ))
        : null}
      {ws.warnings ? (
        <View style={styles.warnBlock}>
          <Text style={styles.warnBlockText}>{ws.warnings}</Text>
        </View>
      ) : null}
      <Text style={styles.eyebrow}>IN THE GLOSSARY</Text>
      {/* Tap a term → in-place definition popup (owner 2026-08-07). The old
          "OPEN THE GLOSSARY ›" link was removed (owner 2026-08-09): it switched
          to the Glossary TAB, which popped this calculator off the stack —
          stranding the user on the general glossary landing with no way back and
          no focused term. The popup shows the SPECIFIC term and keeps every
          input + the scroll position, so the user returns right here to keep
          going. */}
      <Text style={styles.caption}>Tap any term for its definition — it opens right here and keeps your inputs, so you can go right back to your calculation.</Text>
      <View style={styles.chipRow}>
        {ws.glossary.map((g) => (
          <Pressable
            key={g}
            style={styles.glossChip}
            onPress={() => onTerm(g)}
            accessibilityRole="button"
            accessibilityLabel={`Show the glossary definition of ${g}`}
          >
            <Text style={styles.glossText}>{g}</Text>
          </Pressable>
        ))}
      </View>
    </>
  );
});

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.screenBg },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingBottom: 8 },
  back: { fontFamily: fonts.oswaldSemiBold, fontSize: 30, color: colors.textSub, marginTop: -4, paddingRight: 2 },
  title: { fontFamily: fonts.oswaldSemiBold, fontSize: 16, letterSpacing: 1.2, color: colors.textPrimary },
  subtitle: { fontFamily: fonts.barlowRegular, fontSize: 12.5, color: colors.textSub, marginTop: 1 },
  scroll: { padding: 16, paddingBottom: 34, gap: 10 },
  // ── Calc rack: pinned answer stage (owner 2026-08-23) ──────────────────
  stageWrap: { paddingHorizontal: 12, paddingTop: 6, paddingBottom: 2 },
  stageOuter: { borderRadius: 13, borderWidth: 1, borderColor: '#000', padding: 2, gap: 2 },
  stageGlass: {
    borderRadius: 11,
    borderWidth: 1,
    borderColor: '#000',
    backgroundColor: '#0b0d12',
    overflow: 'hidden',
    padding: 12,
    gap: 6,
  },
  bezel: { flexDirection: 'row', gap: 1, borderRadius: 8, overflow: 'hidden' },
  bcell: { flex: 1, backgroundColor: '#191a1f', paddingVertical: 5, paddingHorizontal: 8 },
  bcellWide: { flex: 1.7 },
  bcellK: { fontFamily: fonts.oswaldSemiBold, fontSize: 9, letterSpacing: 1, color: '#74767d' },
  bcellV: { fontFamily: fonts.oswaldMedium, fontSize: 12, letterSpacing: 0.4, color: colors.amberLabel, marginTop: 1 },
  bcellVKey: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 0.6, color: colors.purple, marginTop: 1 },
  eyebrow: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 1.4, color: colors.amber, marginTop: 6 },
  // Function-picker block — scrolls with the page so it clears the top once the
  // user starts filling and the inputs pin up (owner 2026-08-09).
  fnPicker: { gap: 6 },
  // Function-picker radio list (owner 2026-08-09) — clearer than wrapping chips.
  fnList: { gap: 6 },
  fnOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#2a2a30',
    backgroundColor: '#131316',
    paddingVertical: 11,
    paddingHorizontal: 12,
  },
  fnOptionSel: { borderColor: 'rgba(255,198,77,.7)', backgroundColor: '#1a1409' },
  fnRadio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: '#4a4a52',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fnRadioSel: { borderColor: colors.amber },
  fnRadioDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.amber },
  fnOptName: { fontFamily: fonts.oswaldSemiBold, fontSize: 13.5, letterSpacing: 0.3, color: colors.textSecondary },
  fnOptNameSel: { color: colors.amber },
  fnOptFormula: { fontFamily: fonts.mono, fontSize: 11, lineHeight: 15, color: colors.textSub },
  eyebrowTight: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 1.4, color: colors.amber },
  body: { fontFamily: fonts.barlowRegular, fontSize: 14, lineHeight: 20, color: colors.textSecondary },
  caption: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17, color: colors.textSub },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  panel: { gap: 10, borderRadius: 10, borderWidth: 1, borderColor: '#26262c', backgroundColor: '#131316', padding: 12 },
  fieldRow: { gap: 4 },
  fieldHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  fieldName: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 1.2, color: colors.textSecondary },
  helpGlyph: { fontFamily: fonts.barlowMedium, fontSize: 13, color: colors.textSub },
  helpText: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17, color: colors.textSub },
  inputLine: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  input: {
    flex: 1,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#45495a',
    backgroundColor: '#22242e',
    color: colors.textPrimary,
    fontFamily: fonts.barlowMedium,
    fontSize: 16,
    paddingHorizontal: 10,
    paddingVertical: 9,
  },
  unitChip: { borderRadius: 8, borderWidth: 1.5, borderColor: '#45495a', paddingHorizontal: 10, paddingVertical: 9, backgroundColor: '#2a2c36' },
  unitText: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 0.6, color: colors.amber },
  chainUse: { alignSelf: 'flex-start', borderRadius: 7, borderWidth: 1, borderColor: '#245a34', backgroundColor: '#10241a', paddingHorizontal: 9, paddingVertical: 5 },
  chainUseText: { fontFamily: fonts.oswaldSemiBold, fontSize: 10.5, letterSpacing: 0.8, color: '#5bff85' },
  warnText: { fontFamily: fonts.barlowMedium, fontSize: 12.5, lineHeight: 17, color: '#ff9b8f' },
  // Answer destination — pinned at the top of the panel (owner 2026-08-05).
  resultPanel: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,198,77,.4)',
    backgroundColor: '#17140c',
    padding: 10,
    gap: 6,
  },
  resultEyebrow: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 1.2, color: colors.amber },
  resultPlaceholder: { fontFamily: fonts.barlowRegular, fontSize: 13, lineHeight: 18, color: colors.textSub },
  // Free/lapsed weekly-cap UI (owner 2026-08-13): the "# / 10" counter + the
  // CALCULATE trigger that reveals (and counts) one result.
  usageCounter: { fontFamily: fonts.oswaldMedium, fontSize: 11.5, letterSpacing: 0.4, color: colors.amberLabel, marginBottom: 6 },
  calcBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    backgroundColor: colors.amber,
    paddingVertical: 13,
    paddingHorizontal: 16,
  },
  calcBtnText: { fontFamily: fonts.oswaldSemiBold, fontSize: 14, letterSpacing: 1.2, color: '#141007' },
  // Green variant for the guest SIGN IN / CREATE ACCOUNT button (owner 2026-08-13).
  signInBtn: { backgroundColor: colors.green },
  sigBlock: { gap: 5 },
  sigRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sigLabel: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 1.1, color: colors.amberLabel },
  sigHint: { fontFamily: fonts.barlowRegular, fontSize: 12, lineHeight: 16.5, color: colors.textSub },
  resultRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  resultLabel: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 0.9, color: colors.textSecondary, flexShrink: 1 },
  resultRight: { flexDirection: 'row', alignItems: 'center', gap: 8, maxWidth: '72%' },
  resultValueWrap: { flexShrink: 1 },
  resultValue: { fontFamily: fonts.oswaldMedium, fontSize: 19, letterSpacing: 0.4, color: colors.amber },
  resultNote: { fontFamily: fonts.barlowRegular, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
  sendBtn: { borderRadius: 7, borderWidth: 1, borderColor: '#2c2c33', paddingHorizontal: 8, paddingVertical: 5, backgroundColor: '#17171c' },
  sendText: { fontFamily: fonts.oswaldSemiBold, fontSize: 10.5, letterSpacing: 0.8, color: colors.textSecondary },
  // Share / copy result — GREEN with the familiar share glyph (owner 2026-08-07).
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'flex-start',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(55,224,95,.5)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#0d1a11',
    marginTop: 2,
  },
  shareText: { fontFamily: fonts.oswaldSemiBold, fontSize: 10.5, letterSpacing: 0.8, color: colors.green },
  stepsToggle: { fontFamily: fonts.oswaldSemiBold, fontSize: 11.5, letterSpacing: 1, color: colors.textSecondary },
  stepText: { fontFamily: fonts.barlowRegular, fontSize: 13, lineHeight: 19, color: colors.textSecondary },
  formulaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  formula: { fontFamily: fonts.mono, fontSize: 13, color: colors.textPrimary, flexShrink: 1 },
  formulaKey: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 0.8, color: colors.purple },
  chainBanner: { fontFamily: fonts.barlowMedium, fontSize: 12.5, lineHeight: 17, color: '#5bff85' },
  chainRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  chainClear: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1, color: colors.textSub, paddingTop: 1 },
  mistake: { fontFamily: fonts.barlowRegular, fontSize: 13, lineHeight: 19, color: colors.textSecondary },
  warnBlock: { borderLeftWidth: 3, borderLeftColor: colors.amber, backgroundColor: '#151310', borderRadius: 6, padding: 10, marginTop: 4 },
  warnBlockText: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 18, color: colors.textSecondary },
  table: { gap: 3, marginTop: 4 },
  tr: { flexDirection: 'row', gap: 6 },
  th: { color: colors.amber, fontFamily: fonts.oswaldSemiBold, fontSize: 10.5 },
  td: { flex: 1, fontFamily: fonts.barlowRegular, fontSize: 12, lineHeight: 17, color: colors.textSecondary },
  // Tappable glossary chips (owner 2026-08-07) — normal glossary-link styling
  // (NOT purple; purple is reserved for calculator words inside the glossary).
  glossChip: { borderRadius: 7, borderWidth: 1, borderColor: '#2c2c33', paddingHorizontal: 9, paddingVertical: 5, backgroundColor: '#141419' },
  glossText: { fontFamily: fonts.barlowMedium, fontSize: 12, color: colors.textSecondary },
});
