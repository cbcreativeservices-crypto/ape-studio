/**
 * CalcWorkflowRunScreen — the guided workflow RUNNER (Phase 3, owner spec
 * 2026-08-06). Steps through a workflow's calculators one at a time using the
 * SAME shared field/compute panel as the standalone calculators.
 *
 * VALUE PASSING — the heart of the feature:
 *  - A field can IMPORT a numeric result from any EARLIER step whose
 *    QuantityKind matches (distance↔︎distance, time↔︎time; power never fills
 *    voltage). Imports are LIVE: the field derives its value from the upstream
 *    result each render, converted into the field's selected unit — so editing
 *    an earlier step automatically recalculates every dependent later result
 *    (and the user is told how many changed). An old result is never shown as
 *    current.
 *  - CARRY (fix-first 15, owner 2026-11-25): a template step's `carry` links
 *    fill its inputs LIVE from an earlier step's input or answer (the SPL
 *    Estimate's distance with its level, a cable length, a temperature), and
 *    any step offers an earlier INPUT that is the same thing as ⤵ USE. The ↻
 *    note counts every dependent step and names one that cannot be worked out
 *    from the new value (workflowCarry.ts).
 *  - Typing into an imported field converts it to a manual OVERRIDE (labeled,
 *    with ⟲ RESTORE to return to the import).
 *  - Every imported/overridden value carries a small source label.
 *
 * Progress: PREVIOUS · SAVE PROGRESS · CONTINUE / FINISH. Runs persist through
 * workflowStore (drafts survive closing the app); FINISH shows the summary
 * (inputs · results · warnings) with SAVE RESULT and SHARE AS TEXT. Share as
 * image arrives with the next native build (needs a view-capture module).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BACK_HIT_SLOP } from '../../../components/backHitSlop';
import { AccessibilityInfo, Pressable, StyleSheet, Text, TextInput, View, type ScrollView as RNScrollView } from 'react-native';
import { KeyboardAwareScrollView } from '../../../features/keyboard/keyboardControllerSafe';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as Crypto from 'expo-crypto';
import { BACK_GLYPH_MAX_SCALE, colors, fonts } from '../../../theme/tokens';
import { AccuracyNote } from '../../../components/AccuracyNote';
import { confirmDialog, notify } from '../../../lib/confirm';
import type { RootStackParamList } from '../../../navigation/types';
import { useEntitlement } from '../../../features/commercial/EntitlementProvider';
import { useTier } from '../../../features/commercial/useTier';
import { CALC_WEEKLY_LIMIT } from '../../../features/lab/calcUsage';
import { MEMBERSHIP_NOT_CONFIRMED } from '../../../features/commercial/tier';
import { refusalRows, type CalcFunction, type FieldDef, type Workspace } from './calcTypes';
import { aliasUnitFits, chainFits, fmt, fmtCarried, liveImport, outputUnits, parseQuantity, unitFits, unitsFor } from './calcUnits';
import { FieldRow, buildValues, defaultUnitIdx, formatOutput, runCompute, type ComputeResult } from './calcPanel';
import type { BoundInput, EstimateId, Project, SavedRunSummary, ValueSource, Workflow, WorkflowRun } from './workflowModel';
import { answeredInWords, carriedInputs, carriedValue, carrySource, dependentSteps, inputOfferFits, noteDependents, recalcNoteText, waitingText } from './workflowCarry';
import { ESTIMATE_SOURCE_LABEL, estimateButton, estimateFor, estimateLabel, estimateReach, estimateReportLine, estimateResultText, estimateText, estimateValue, estimatedOutputs, estimatesFedBy, withEstimateLabels } from './workflowEstimate';
import { workflowLimitsFor } from './workflowModel';
import { workflowGeneration, workflowListUnreadable, workflowStore } from './workflowStore';
import { WORKFLOW_TEMPLATES, resolveStep, validateWorkflow } from './workflowCatalog';
import { summaryToText } from './CalcResultsScreen';
import { buildReportFromSummary } from './calcReport';
import { ReportCard } from './ReportCard';
import * as shareImage from './shareImage';
// Tablet (owner 2026-09-29): a page of rows/cards - capped at the card column
// and centred instead of stretching rows 990 pt wide. No-op on a phone.
import { cardColumn } from '../../../theme/readingColumn';
import { useLatchedPress } from '../../../lib/latch';
import { shareText as shareTextSheet } from '../../../lib/shareSheet';
import { safeGoBack } from '../../../lib/safeGoBack';
// Screen Guide (2026-10-31): the header ⓘ "this screen, explained" — one
// guide for a step, one for the finished report. The ✓ VERIFIED chip stays.
import { ScreenGuideHintAnchor, ScreenGuideHost, ScreenGuideKey } from '../../../features/lab/screenGuide';
import { CALC_SCREEN_GUIDES } from './calcScreenGuides';

type Nav = NativeStackNavigationProp<RootStackParamList>;

type StepComputed = {
  resolved: { ws: Workspace; fn: CalcFunction } | null;
  fields: FieldDef[];
  /** Effective raw text per field — imports derived LIVE from upstream. */
  effRaw: Record<string, string>;
  result: ComputeResult;
  complete: boolean;
  /** Fields whose saved import points at an answer that no longer fits them
   *  (D41 follow-up J5c): the field reads empty WITH a reason, offers its
   *  ⤵ USE buttons again, and typing makes it a plain manual value. */
  refusedImports: string[];
  /** This step's inputs as values a later step may carry (fix-first 15). */
  carried: ReturnType<typeof carriedInputs>;
  /** Round 2 (2026-11-25): a carried gauge the carry moved to a size the
   *  table lists, with the words that say so, by field key. */
  snapNotes: Record<string, string>;
  /** Round 2: the fields filled with a stated ESTIMATE, and what it worked
   *  out to (null: the input it needs is not entered yet). */
  estimates: Record<string, ReturnType<typeof estimateValue>>;
};

/** A field's template CARRY (fix-first 15, owner 2026-11-25) as a bound live
 *  import, used wherever the learner has set nothing for that field: typing
 *  over it makes a restorable OVERRIDE, exactly as over a ⤵ USE import. */
function linkedBound(workflow: Workflow, stepIndex: number, f: FieldDef): BoundInput | undefined {
  const src = carrySource(workflow, stepIndex, f.key);
  return src ? { raw: '', unitIdx: defaultUnitIdx(f), source: src } : undefined;
}

/** Human line for a source label (spec: "Entered manually", "From Speed of
 *  Sound", "From Church Sanctuary project", "Manually overridden"…). */
function sourceLabel(src: ValueSource, stepName: (i: number) => string, projectName?: string): string | null {
  switch (src.kind) {
    case 'manual':
      return null; // typing is the default — no badge noise
    case 'prior-step':
      return `From ${stepName(src.stepIndex)} (step ${src.stepIndex + 1})`;
    case 'project':
      return `From ${projectName ?? 'saved'} project · ${src.valueLabel}`;
    case 'fixed':
      return 'Fixed workflow value';
    case 'estimate':
      return ESTIMATE_SOURCE_LABEL;
    case 'override':
      return 'Manually overridden';
  }
}

/**
 * The saved SUMMARY of a finished run — the results view, SHARE AS TEXT and
 * SAVE RESULT all read it. Module level (calc audit R2, 2026-11-27) so the
 * tests run this very loop, as they run computeChain.
 */
function buildRunSummary(
  workflow: Workflow,
  run: WorkflowRun,
  computed: StepComputed[],
  stepName: (i: number) => string,
  markedAt: (i: number) => ReadonlySet<number> | undefined,
): SavedRunSummary {
  const inputs: SavedRunSummary['inputs'] = [];
  const results: SavedRunSummary['results'] = [];
  const warnings = new Set<string>();
  computed.forEach((c, i) => {
    if (!c.resolved) return;
    const step = `${i + 1}. ${c.resolved.fn.name}`;
    for (const f of c.fields) {
      const b = run.steps[i]?.inputs[f.key] ?? linkedBound(workflow, i, f);
      const units = unitsFor(f.quantity, f.unitIds);
      const u = units[(b?.unitIdx ?? defaultUnitIdx(f)) % units.length];
      const raw = c.effRaw[f.key] ?? '';
      if (raw.trim() === '') {
        warnings.add(`Step ${i + 1} (${c.resolved.fn.name}): missing value for ${f.name}.`);
        continue;
      }
      const src = b ? sourceLabel(b.source, stepName, run.projectName) : null;
      // A carry that CHANGED the answer (9 AWG checked as 8 AWG) stays in the
      // report's INPUTS, and its words go with it (calc audit R2 K10).
      const snapped = c.snapNotes[f.key];
      inputs.push({ label: f.name, value: raw, unit: u.label, source: src ?? 'Entered manually', step, ...(snapped ? { carriedChanged: true as const } : {}) });
      if (snapped) warnings.add(`Step ${i + 1} (${c.resolved.fn.name}): ${snapped}`);
      if (b?.source.kind === 'override') warnings.add(`${f.name} in step ${i + 1} was manually overridden.`);
      // A stated estimate is said in the report too (round 2, 2026-11-25).
      const est = c.estimates[f.key];
      if (est) warnings.add(estimateReportLine(i + 1, f, b?.unitIdx ?? defaultUnitIdx(f), est));
    }
    const marks = markedAt(i);
    if (c.result.computeError) warnings.add(`Step ${i + 1} (${c.resolved.fn.name}) could not be worked out — check its inputs.`);
    // A refused step reports its refusal, never a figure beside it as a result.
    if (c.result.refused) {
      for (const o of refusalRows(c.result.outputs)) warnings.add(`Step ${i + 1} (${c.resolved.fn.name}): ${o.text}`);
    } else {
      // The step's headline row (calc audit R2 K02): the report leads with it.
      const headline = c.resolved.fn.primaryResultLabel;
      c.result.outputs.forEach((o, oi) => {
        const primary = headline !== undefined && o.label === headline ? { primary: true as const } : {};
        if ('value' in o) results.push({ label: estimateLabel(o.label, !!marks?.has(oi)), value: formatOutput(o, 4, 0), unit: '', step, ...primary });
        else results.push({ label: o.label, value: o.text, unit: '', step, ...primary });
      });
    }
    if (c.resolved.ws.warnings) warnings.add(c.resolved.ws.warnings);
  });
  warnings.add('These values are planning estimates from the stated formulas — verify final results with appropriate measurement tools.');
  return {
    id: run.id,
    workflowName: workflow.name,
    projectName: run.projectName,
    completedAt: run.completedAt ?? new Date().toISOString(),
    inputs,
    results,
    warnings: [...warnings],
    notes: run.notes?.trim() || undefined,
  };
}

/**
 * The compute chain (the runner's `computed`): every step, in order, imports
 * resolved LIVE. `estScale` (round 2, 2026-11-25) scales every stated
 * ESTIMATE: the runner works the chain out again at other estimates to tell
 * which answers really depend on one (workflowEstimate `estimatedOutputs`).
 */
function computeChain(workflow: Workflow | null, run: WorkflowRun | null, estScale = 1): StepComputed[] {
  if (!workflow || !run) return [];
  const out: StepComputed[] = [];
  workflow.steps.forEach((step, i) => {
    const resolved = resolveStep(step);
    const fields = resolved
      ? resolved.fn.inputs.map((k) => resolved.ws.fields.find((f) => f.key === k)).filter((f): f is FieldDef => !!f)
      : [];
    const bound = run.steps[i]?.inputs ?? {};
    const effRaw: Record<string, string> = {};
    const unitSel: Record<string, number> = {};
    const refusedImports: string[] = [];
    const snapNotes: Record<string, string> = {};
    const estimated: FieldDef[] = [];
    for (const f of fields) {
      const b = bound[f.key] ?? linkedBound(workflow, i, f);
      unitSel[f.key] = b?.unitIdx ?? defaultUnitIdx(f);
      if (b && b.source.kind === 'prior-step' && b.source.inputKey != null && f.quantity === 'list') {
        // A carried LIST arrives as typed in the same list field earlier.
        effRaw[f.key] = out[b.source.stepIndex]?.effRaw[b.source.inputKey] ?? '';
      } else if (b && b.source.kind === 'prior-step') {
        // LIVE import: derive from the upstream step's CURRENT output.
        // Finite only: fmt(NaN) is "—", which the field then flagged as the
        // user's own unreadable typing. `fits`: the same unit AND meaning
        // rule as the offer below — a relabelled output must still fit this
        // field, and a saved run's import that no longer means the same
        // thing (D41) never shows a wrong figure.
        const li = liveImport(out, b.source, f);
        const o = li?.o;
        if (o && li?.fits && o.quantity === f.quantity && Number.isFinite(o.value)) {
          const units = unitsFor(f.quantity, f.unitIds);
          const u = units[unitSel[f.key] % units.length];
          effRaw[f.key] = fmtCarried(u.fromBase(o.value), f.quantity);
          // A snapped carry (round 2, 2026-11-25): a gauge Table 310.16 does
          // not list arrives as the next thicker size it does, said in words.
          const cv = carriedValue(b.source, o.value);
          if (cv.note) {
            snapNotes[f.key] = cv.note;
            // NaN: a gauge finer than 14 AWG carries nothing (words only).
            effRaw[f.key] = Number.isFinite(cv.value) ? fmtCarried(u.fromBase(cv.value), f.quantity) : '';
          }
        } else {
          effRaw[f.key] = ''; // upstream incomplete/missing — honestly empty
          // …or an answer that no longer fits: empty, and the field says why.
          if (li && !li.fits) refusedImports.push(f.key);
        }
      } else if (b && b.source.kind === 'estimate' && resolved && estimateFor(step, resolved.fn.inputs, f.key) === b.source.id) {
        estimated.push(f); // worked out below, from this step's other inputs
      } else {
        // (An estimate that no longer fits this step's calculator holds no
        // digits: its raw is '', so the field reads empty, to be typed.)
        effRaw[f.key] = b?.raw ?? '';
      }
    }
    // A stated ESTIMATE (round 2, owner 2026-11-25): live from the same
    // step's other inputs as entered now, in the field's own unit.
    const estimates: StepComputed['estimates'] = {};
    for (const f of estimated) {
      const b = bound[f.key];
      if (b?.source.kind !== 'estimate') continue;
      const est = estimateValue(b.source.id, fields, effRaw, unitSel);
      estimates[f.key] = est;
      const units = unitsFor(f.quantity, f.unitIds);
      effRaw[f.key] = est ? fmtCarried(units[unitSel[f.key] % units.length].fromBase(est.value * estScale), f.quantity) : '';
    }
    const values = resolved ? buildValues(fields, effRaw, unitSel) : null;
    const result = runCompute(resolved?.fn ?? null, values, fields);
    // A refused step is not complete — like an error, it is not counted.
    out.push({ resolved, fields, effRaw, result, complete: values != null && !result.computeError && !result.refused, refusedImports, carried: carriedInputs(fields, effRaw, unitSel), snapNotes, estimates });
  });
  return out;
}

export function CalcWorkflowRunScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteProp<RootStackParamList, 'CalcWorkflowRun'>>();
  const { entitlement, resolved, tierKnown, tierReadFailed } = useEntitlement();
  // ⛔ WORKFLOWS ARE ACADEMY-ONLY — RE-CHECKED HERE (evening hunt 1,
  // 2026-10-02). The lab's gate lets a tap through while the tier is still
  // unknown (`!resolved` counts as allowed, so a member is never sold what they
  // hold), and nothing re-checked once the read landed: a free account that
  // tapped a workflow in the first seconds after launch kept a runner that
  // shows every answer, with no weekly cap, for as long as it stayed open.
  // Once the tier is KNOWN and is not a member, the answers are withheld.
  const tier = useTier();
  const workflowBlocked = tier !== 'unknown' && tier !== 'member';
  // Blocked because the membership read FAILED (no remembered tier), not
  // because the account is known to be free (hunt 4, 2026-10-03): the
  // honest "not confirmed" words, never the membership sell — as CalcLab.
  const tierUnconfirmed = tier === 'guest' && !tierKnown;
  const workflowBlockedRef = useRef(workflowBlocked);
  workflowBlockedRef.current = workflowBlocked;
  // PIN THE INPUTS ON FOCUS (owner 2026-08-07) — see CalcWorkspaceScreen: the
  // keyboard would otherwise cover the fields being typed into, and the shared
  // KeyboardAwareScrollView degrades to a plain ScrollView on builds without
  // the native keyboard-controller module.
  const scrollRef = useRef<RNScrollView | null>(null);
  const inputsYRef = useRef(0);
  const pinInputs = useCallback(() => {
    const y = Math.max(0, inputsYRef.current - 8);
    setTimeout(() => scrollRef.current?.scrollTo({ y, animated: true }), 60);
  }, []);
  // workflowLimitsFor, not WORKFLOW_LIMITS[entitlement] — the 'anonymous' boot
  // row has canResume FALSE, which hid the SAVE key and discarded a member's
  // in-progress draft on first paint (roll-out 2026-09-11).
  const limits = workflowLimitsFor(entitlement, resolved);

  const [workflow, setWorkflow] = useState<Workflow | null>(null);
  const [run, setRun] = useState<WorkflowRun | null>(null);
  const [outUnit, setOutUnit] = useState<Record<string, number>>({});
  const [recalcNote, setRecalcNote] = useState<string | null>(null);
  /** The last edited value (fix-first 15): the ↻ note is worked out from the
   *  RECOMPUTED steps, so it can say which dependent step has no answer. */
  // `before` (round 2, 2026-11-25): which steps were complete BEFORE the edit,
  // so the note speaks only of steps the learner has started or had finished.
  const [recalc, setRecalc] = useState<{ from: number; fieldKey: string; fieldName: string; before: boolean[] } | null>(null);
  const [resultSaved, setResultSaved] = useState(false);
  // Saved Projects (Phase 4): attach one to the run; its compatible values are
  // offered to matching inputs. Runs never write back into a project.
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectPickerOpen, setProjectPickerOpen] = useState(false);
  useEffect(() => {
    void workflowStore.listProjects().then(setProjects);
  }, []);
  const runRef = useRef<WorkflowRun | null>(null);
  runRef.current = run;
  /** The run object the store last answered "saved" for (perf hunt
   *  2026-10-03). The 1 s autosave re-wrote an UNCHANGED run — after RESUME
   *  (the draft it had just read) and after every step change / FINISH, whose
   *  own save had already landed — each one a read, parse, stringify and
   *  write of the whole drafts blob. Runs are replaced, never mutated, so the
   *  same object means nothing new to save. Set only from a write result. */
  const lastPersistedRef = useRef<WorkflowRun | null>(null);
  /** The draft the user said "Start over" to — deleted once the new run saves. */
  const abandonedDraftRef = useRef<string | null>(null);
  // The account this screen's run belongs to (night bug pass 3, 2026-10-01):
  // every save passes it, so the 1 s autosave or a SAVE that lands after a
  // sign-out wipe is dropped instead of writing this run into the next session.
  const storeGenRef = useRef(workflowGeneration());
  // The share-card view captured for SHARE AS IMAGE (buttons live outside it).
  const shareRef = useRef<View | null>(null);

  // ---- Load workflow (saved or template) + resume/create the run -----------
  useEffect(() => {
    let alive = true;
    void (async () => {
      // Both reads at once (perf hunt 2026-10-03): the saved drafts were read
      // only after the workflows list had landed — two storage round trips in
      // a row before the first step could paint. Nothing below changes: the
      // drafts are still consulted only once the workflow is found.
      const [list, runs] = await Promise.all([workflowStore.listWorkflows(), workflowStore.listRuns()]);
      const found = list.find((w) => w.id === route.params.id) ?? WORKFLOW_TEMPLATES.find((w) => w.id === route.params.id);
      if (!found) {
        // notify: Alert.alert is a no-op on RN-web — the OK→goBack exit never
        // appeared and the screen sat on "Loading workflow…" (B-013/B-063).
        if (alive) notify('Workflow unavailable', 'This workflow could not be loaded. Go back and open it again, or pick another workflow.', () => safeGoBack(navigation));
        return;
      }
      const { workflow: valid, dropped } = validateWorkflow(found);
      if (!alive) return;
      setWorkflow(valid);
      if (dropped > 0) {
        notify('Workflow repaired', `${dropped} step${dropped === 1 ? '' : 's'} referenced a calculator that no longer exists and ${dropped === 1 ? 'was' : 'were'} skipped.`);
      }
      void workflowStore.touchRecent(valid.id);

      const blank = (): WorkflowRun => ({
        id: Crypto.randomUUID(),
        workflowId: valid.id,
        workflowName: valid.name,
        startedAt: new Date().toISOString(),
        stepIndex: 0,
        steps: valid.steps.map(() => ({ inputs: {}, stale: false })),
      });

      const draft = runs.find((r) => r.workflowId === valid.id && !r.completedAt);
      if (!alive) return;
      // A failed READ of the saved drafts is not "no saved progress" (hunt 6,
      // 2026-10-03 — the hunt-5 unreadable-list class): the runner opened a
      // blank run as if nothing had been saved, and every autosave of it then
      // failed in silence (the store never writes over an unread list), so the
      // learner's new progress was lost on leaving with nothing said.
      if (workflowListUnreadable(runs) && limits.canResume && !workflowBlockedRef.current) {
        notify(
          'Saved progress not read',
          'Your saved progress couldn’t be read from this device just now — it isn’t lost. This run can’t be saved until your saved progress can be read: leave the workflow and open it again in a moment.',
        );
      }
      // A draft started BEFORE the workflow was last edited is keyed to the old
      // steps (inputs by step index + field key): a reorder/swap with the same
      // step count resumed values into different calculators. Start fresh.
      const draftFits =
        draft != null &&
        draft.steps.length === valid.steps.length &&
        !(Date.parse(draft.startedAt) < Date.parse(valid.updatedAt));
      // No resume question over the members-only notice below.
      if (draft && limits.canResume && draftFits && !workflowBlockedRef.current) {
        // confirmDialog: Alert.alert is a no-op on RN-web, so `run` was never
        // set and the screen stayed on "Loading workflow…" with no exit
        // (B-013/B-063). The cancel path ALWAYS sets a run — no dismissal
        // leaves the runner without one.
        confirmDialog(
          'Resume previous progress?',
          'An unfinished run of this workflow was found.',
          'Resume',
          () => {
            // Just read from the store: already saved as it is.
            lastPersistedRef.current = draft;
            setRun(draft);
          },
          {
            cancelText: 'Start over',
            onCancel: () => {
              // The abandoned draft goes, or it is offered again next time —
              // but only once the NEW run is saved with something in it (bug
              // pass 2026-10-01). onCancel also fires on a scrim tap and on
              // Android BACK, so deleting here destroyed a saved draft when
              // the user only meant to dismiss the question or leave.
              abandonedDraftRef.current = draft.id;
              setRun(blank());
            },
          },
        );
      } else {
        setRun(blank());
      }
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route.params.id]);

  // Persist the draft whenever the screen loses focus (drafts survive closing
  // the app; the explicit SAVE PROGRESS button also calls this).
  const persist = useCallback(async (): Promise<boolean | 'blank'> => {
    const r = runRef.current;
    if (!r || !limits.canResume) return false;
    // Nothing entered yet: saving the blank run made every later open of this
    // workflow ask "Resume previous progress?" about a run that has no progress.
    // 'blank', not true (evening hunt 2): nothing was written, so SAVE must not
    // answer "Progress saved." for it.
    if (r.stepIndex === 0 && !r.completedAt && r.steps.every((st) => Object.keys(st.inputs).length === 0)) return 'blank';
    // A FINISHED run is removed, not stored (calc check B, 2026-10-03): nothing
    // ever resumes a completed run, and keeping each one grew the runs blob
    // toward Android's 2 MB row limit. Stepping back into the steps clears
    // completedAt (goTo), so that run is saved as a draft again.
    const ok = r.completedAt
      ? await workflowStore.finishRun(r.id, storeGenRef.current)
      : await workflowStore.saveRun(r, storeGenRef.current);
    if (ok) lastPersistedRef.current = r;
    // "Start over" was chosen: the old draft is retired now that the new run
    // has real progress saved in its place (see the resume prompt).
    const old = abandonedDraftRef.current;
    if (ok && old && old !== r.id) {
      abandonedDraftRef.current = null;
      void workflowStore.deleteRun(old, storeGenRef.current);
    }
    return ok;
  }, [limits.canResume]);
  useEffect(() => {
    const unsub = navigation.addListener('beforeRemove', (e) => {
      // Not on a root RESET (night bug pass 2, 2026-10-01): that is a sign-out
      // or a single-device kick, which wipes this device's `ape:*` data around
      // the reset (SingleDeviceGuard wipes first, then resets) — so saving here
      // could write the previous account's draft back into the next session's
      // storage after the wipe. Every other exit still saves.
      if (e.data.action.type === 'RESET') return;
      void persist();
    });
    return unsub;
  }, [navigation, persist]);
  // Debounced auto-persist (spec: closing the app mid-run must not lose the
  // draft) — a force-quit loses at most the last second of typing.
  useEffect(() => {
    if (!run || !limits.canResume) return;
    const t = setTimeout(() => {
      // Already stored exactly as it is — nothing for the autosave to write.
      if (runRef.current === lastPersistedRef.current) return;
      void persist();
    }, 1000);
    return () => clearTimeout(t);
  }, [run, limits.canResume, persist]);

  // ---- The compute chain: every step, in order, imports resolved LIVE ------
  const computed: StepComputed[] = useMemo(() => computeChain(workflow, run), [workflow, run]);

  const n = workflow?.steps.length ?? 0;
  const idx = run ? Math.min(run.stepIndex, n) : 0; // idx === n → results view
  /** Steps whose answers rest on a stated ESTIMATE (round 2, 2026-11-25),
   *  each mapped to the step whose estimate it rests on: those answers say
   *  ESTIMATE, the final panel count included. */
  const estimateOf = useMemo(() => {
    if (!workflow || !run) return new Map<number, number>();
    return estimateReach(
      n,
      (i) => computed[i]?.fields.map((x) => x.key) ?? [],
      (i, key) => {
        const f = computed[i]?.fields.find((x) => x.key === key);
        return f ? (run.steps[i]?.inputs[key] ?? linkedBound(workflow, i, f))?.source : undefined;
      },
      (i, key) => key in (computed[i]?.estimates ?? {}),
    );
  }, [workflow, run, computed, n]);
  /** Per step, the answers that CHANGE when the estimate changes (worked out
   *  again at ½×, 1.01× and 2× the estimate): only those say "(ESTIMATE)". An
   *  answer the estimate does not enter (ABSORPTION NEEDED = 0.161·V/RT) never
   *  does. */
  const estimateMarks = useMemo(() => {
    if (!computed.some((c) => Object.keys(c.estimates).length > 0)) return new Map<number, Set<number>>();
    return estimatedOutputs(computed, [0.5, 1.01, 2].map((k) => computeChain(workflow, run, k)));
  }, [computed, workflow, run]);
  const markedAt = (i: number) => (estimateOf.has(i) ? estimateMarks.get(i) : undefined);
  // Shown with each such answer label marked "(ESTIMATE)" (round 2): a display
  // copy — imports still match the calculators' own labels.
  const cur = idx < n ? withEstimateLabels(computed[idx], markedAt(idx)) : null;
  const stepName = useCallback((i: number) => computed[i]?.resolved?.fn.name ?? `step ${i + 1}`, [computed]);

  // ---- Mutations ------------------------------------------------------------
  const setBound = (fieldKey: string, next: BoundInput | null) => {
    setRun((r) => {
      if (!r) return r;
      const steps = r.steps.map((s, i) => {
        if (i !== idx) return s;
        const inputs = { ...s.inputs };
        if (next == null) delete inputs[fieldKey];
        else inputs[fieldKey] = next;
        return { ...s, inputs };
      });
      return { ...r, steps };
    });
  };

  /** The ↻ note for the last edit (fix-first 15): every later step whose live
   *  imports or carried inputs depend on that value, directly or through
   *  another step, counted from the RECOMPUTED steps — a dependent step that
   *  cannot be worked out from the new value is named in words, never counted
   *  as "recalculated". */
  const recalcText = useMemo(() => {
    if (!recalc || !workflow || !run) return null;
    // An ESTIMATE worked out from the edited value changes with it (round 2):
    // its dependents count too.
    const keys = [recalc.fieldKey, ...estimatesFedBy(computed[recalc.from]?.estimates ?? {}, run.steps[recalc.from]?.inputs ?? {}, recalc.fieldKey)];
    const deps = [
      ...new Set(
        keys.flatMap((key) =>
          dependentSteps(
            n,
            (i) => computed[i]?.fields.map((x) => x.key) ?? [],
            (i, k) => {
              const f = computed[i]?.fields.find((x) => x.key === k);
              return f ? (run.steps[i]?.inputs[k] ?? linkedBound(workflow, i, f))?.source : undefined;
            },
            recalc.from,
            key,
          ),
        ),
      ),
    ].sort((a, b) => a - b);
    // Only steps that were complete before the edit, or that the learner has
    // started and that now work out (round 2, 2026-11-25): "can't be worked
    // out" is said only of a step that WAS finished.
    const shown = noteDependents(deps, (i) => Object.keys(run.steps[i]?.inputs ?? {}).length > 0, (i) => !!recalc.before[i], (i) => !!computed[i]?.complete);
    return recalcNoteText(recalc.fieldName, shown, (i) => !!computed[i]?.complete);
  }, [recalc, workflow, run, computed, n]);
  useEffect(() => {
    if (recalcText) AccessibilityInfo.announceForAccessibility?.(recalcText);
  }, [recalcText]);
  /** Note that `f` (on this step) changed. While the SAME field keeps being
   *  edited, the completeness from before its FIRST keystroke is kept: clearing
   *  a value and retyping it must not forget a step that was finished. */
  const markRecalc = (f: FieldDef) =>
    setRecalc((p) =>
      p && p.from === idx && p.fieldKey === f.key
        ? { ...p, fieldName: f.name, before: p.before }
        : { from: idx, fieldKey: f.key, fieldName: f.name, before: computed.map((c) => c.complete) },
    );
  /** A plain note (SAVE's answer), or none — it replaces the ↻ note. */
  const showNote = (text: string | null) => {
    setRecalc(null);
    setRecalcNote(text);
  };

  const onEditField = (f: FieldDef, text: string) => {
    const existing = run?.steps[idx]?.inputs[f.key] ?? (workflow ? linkedBound(workflow, idx, f) : undefined);
    // An import that no longer fits (J5c) has nothing to restore: typing over
    // it is a plain manual value, never an override offering ⟲ RESTORE.
    const deadImport = existing?.source.kind === 'prior-step' && !!computed[idx]?.refusedImports.includes(f.key);
    if (existing && existing.source.kind === 'prior-step' && !deadImport) {
      // Typing over an import = manual OVERRIDE (restorable).
      setBound(f.key, { raw: text, unitIdx: existing.unitIdx, source: { kind: 'override', replaced: existing.source } });
      return;
    }
    const unitIdx = existing?.unitIdx ?? defaultUnitIdx(f);
    const source: ValueSource = existing?.source.kind === 'override' ? existing.source : { kind: 'manual' };
    setBound(f.key, { raw: text, unitIdx, source });
    // Editing an earlier step's value updates dependent later results — say
    // so, from the recomputed steps (recalcText; nothing shows when none do).
    setRecalcNote(null);
    markRecalc(f);
  };

  const onCycleUnit = (f: FieldDef) => {
    const units = unitsFor(f.quantity, f.unitIds);
    // A carried field keeps its link: only the shown unit changes.
    const existing = run?.steps[idx]?.inputs[f.key] ?? (workflow ? linkedBound(workflow, idx, f) : undefined);
    const curIdx = existing?.unitIdx ?? defaultUnitIdx(f);
    const nextIdx = (curIdx + 1) % units.length;
    // A value that CAME FROM somewhere (a saved project, a workflow constant)
    // is a quantity, not digits: cycling the unit must convert it. Keeping the
    // digits turned a project's 10 m into 10 ft under the project's own label.
    let raw = existing?.raw ?? '';
    if (existing && (existing.source.kind === 'project' || existing.source.kind === 'fixed')) {
      const typed = parseQuantity(raw);
      if (typed !== null) {
        const from = units[curIdx % units.length];
        raw = fmt(units[nextIdx].fromBase(from.toBase(typed)), 6);
      }
    }
    setBound(f.key, {
      raw,
      unitIdx: nextIdx,
      source: existing?.source ?? { kind: 'manual' },
    });
  };

  const importFrom = (f: FieldDef, fromStep: number, outputLabel: string, outputIndex: number, inputKey?: string) => {
    const unitIdx = run?.steps[idx]?.inputs[f.key]?.unitIdx ?? defaultUnitIdx(f);
    showNote(null);
    if (inputKey != null) {
      // An earlier step's INPUT (fix-first 15) is carried by its field key.
      setBound(f.key, { raw: '', unitIdx, source: { kind: 'prior-step', stepIndex: fromStep, outputLabel, inputKey } });
      return;
    }
    setBound(f.key, {
      raw: '',
      unitIdx,
      source: { kind: 'prior-step', stepIndex: fromStep, outputLabel, outputIndex },
    });
  };

  const restoreImport = (f: FieldDef) => {
    const existing = run?.steps[idx]?.inputs[f.key];
    if (existing && existing.source.kind === 'override') {
      // Never back to an import that no longer fits (J5c) — the button is hidden too.
      const was = existing.source.replaced;
      if (was.kind === 'prior-step' && liveImport(computed, was, f)?.fits === false) return;
      setBound(f.key, { raw: '', unitIdx: existing.unitIdx, source: was });
    }
  };

  const attachedProject = projects.find((p) => p.id === run?.projectId) ?? null;
  const attachProject = (p: Project | null) => {
    setProjectPickerOpen(false);
    setRun((r) => (r ? { ...r, projectId: p?.id, projectName: p?.name } : r));
  };

  /** Copy a project value into the field (static — a project is a snapshot of
   *  the venue/rig; runs never write back into it). */
  const importFromProject = (f: FieldDef, v: Project['values'][number]) => {
    const units = unitsFor(f.quantity, f.unitIds);
    const uIdx = run?.steps[idx]?.inputs[f.key]?.unitIdx ?? defaultUnitIdx(f);
    const u = units[uIdx % units.length];
    setBound(f.key, {
      raw: fmtCarried(u.fromBase(v.baseValue), f.quantity),
      unitIdx: uIdx,
      source: { kind: 'project', projectId: run?.projectId ?? '', valueLabel: v.label },
    });
    setRecalcNote(null);
    markRecalc(f);
  };

  /** "I DON'T KNOW IT" (round 2, owner 2026-11-25): fill the field with its
   *  stated ESTIMATE, worked out live; typing a value replaces it. */
  /** Does this carried/imported value come from a stated estimate (the
   *  estimated input itself, or an answer that depends on it)? */
  const carriesEstimate = (src: Extract<ValueSource, { kind: 'prior-step' }>): boolean => {
    const up = computed[src.stepIndex];
    if (!up) return false;
    if (src.inputKey != null) return src.inputKey in up.estimates;
    const oi = up.result.outputs.findIndex((o) => o.label === src.outputLabel);
    return oi >= 0 && !!markedAt(src.stepIndex)?.has(oi);
  };
  const applyEstimate = (f: FieldDef, id: EstimateId) => {
    setBound(f.key, { raw: '', unitIdx: run?.steps[idx]?.inputs[f.key]?.unitIdx ?? defaultUnitIdx(f), source: { kind: 'estimate', id } });
    setRecalcNote(null);
    markRecalc(f);
  };

  const goTo = (next: number) => {
    showNote(null);
    // Stepping back INTO the steps re-opens a finished run (toddler pass
    // 2026-09-30). `completedAt` used to survive the step back, so edits made
    // after FINISH were saved on a run marked complete — which the resume
    // search skips — and were lost on the next visit. FINISH stamps it again.
    // runRef takes the NEW run before persist() reads it (evening hunt 2,
    // 2026-10-02): setRun lands on the next render, so persist() used to save
    // the run as it was BEFORE this tap — FINISH stored an unfinished draft,
    // and START AGAIN inside the 1 s autosave window (which cancels that
    // timer) left it that way: the finished run came back as "Resume
    // previous progress?".
    const r0 = runRef.current;
    if (!r0) return;
    const nextRun = { ...r0, stepIndex: next, completedAt: next < n ? undefined : r0.completedAt };
    runRef.current = nextRun;
    setRun(nextRun);
    // Same reason for the SAVED ✓: the saved summary may no longer match.
    if (next < n) setResultSaved(false);
    void persist();
  };

  const onFinish = () => {
    const r0 = runRef.current;
    if (!r0) return;
    const nextRun = { ...r0, stepIndex: n, completedAt: new Date().toISOString() };
    runRef.current = nextRun; // see goTo — persist() must save the FINISHED run
    setRun(nextRun);
    void persist();
  };

  // ---- Summary (results view + share text) ----------------------------------
  const summary: SavedRunSummary | null = useMemo(() => {
    if (!workflow || !run || idx < n) return null;
    return buildRunSummary(workflow, run, computed, stepName, markedAt);
  }, [workflow, run, idx, n, computed, stepName, estimateOf, estimateMarks]);
  /** The summary ON SCREEN now — SAVE RESULT compares against it after the write. */
  const summaryRef = useRef<SavedRunSummary | null>(null);
  summaryRef.current = summary;

  // ONE formatted-text layout for sharing — shared with the Saved Results screen.
  const shareText = () => {
    if (!summary) return;
    shareTextSheet({ message: summaryToText(summary) }).catch(() => {});
  };

  /** SHARE AS IMAGE (Phase 5): capture the branded summary card as a PNG and
   *  open the native share sheet. Honest fallback when the native capture
   *  modules aren't in this installed build yet. */
  // One share sheet at a time (pattern P9, 2026-10-02): a double tap opened
  // a second sheet, iOS refused it ("another share request is being
  // processed"), captureAndShare answered false and the learner was told
  // image sharing isn't available on this device.
  const shareAsImage = useLatchedPress(async () => {
    const ok = await shareImage.captureAndShare(shareRef.current, 'Workflow results');
    if (!ok) {
      // notify, not Alert.alert: RN-web's Alert is a no-op (B-018/B-062).
      notify('Image sharing unavailable', 'Sharing as an image isn’t available on this device. You can use SHARE AS TEXT instead.');
    }
  });

  const saveResult = async () => {
    if (!summary) return;
    // Not before the tier is known (night bug pass 2, 2026-10-01): `limits` is
    // the unlimited academy row until the entitlement read lands, so a guest
    // (0 results) or a free account at its 10 could save past the limit.
    if (!resolved) {
      notify('One moment', 'Still checking your account. Tap SAVE RESULT again in a moment.');
      return;
    }
    // Signed in, but the membership read FAILED (tier sweep 2026-10-03):
    // "Sign in" to a signed-in learner is untrue — the CalcProjects words.
    if (limits.savedResults === 0 && tierUnconfirmed) {
      notify(
        tierReadFailed ? 'Membership not confirmed' : 'One moment',
        tierReadFailed ? MEMBERSHIP_NOT_CONFIRMED : 'Still checking your account. Try again in a moment.',
      );
      return;
    }
    if (limits.savedResults === 0) {
      notify('Sign in to save results', 'Saving workflow results needs an account. You can still share this result now.');
      return;
    }
    const existing = await workflowStore.listResults();
    if (limits.savedResults != null && existing.length >= limits.savedResults && !existing.some((r) => r.id === summary.id)) {
      notify('Result limit reached', `A free account keeps up to ${limits.savedResults} results. Academy membership removes the limit.`);
      return;
    }
    const ok = await workflowStore.saveResult(summary, storeGenRef.current);
    // SAVED ✓ only for the summary that was WRITTEN (hunt 5, 2026-10-03): notes
    // typed while the save was in flight re-armed SAVE, then this landed and
    // claimed SAVED ✓ over notes that were never stored — and START AGAIN mid-
    // save carried the ✓ onto the next run's results. A summary that has since
    // changed keeps SAVE RESULT.
    if (ok) {
      if (summaryRef.current === summary) setResultSaved(true);
      return;
    }
    // Fenced by an account wipe: nothing failed, and no popup for the next person.
    if (storeGenRef.current === workflowGeneration()) notify('Save failed', 'The result could not be saved. Try again.');
  };

  // ---- Render ---------------------------------------------------------------
  if (workflowBlocked) {
    // Same words as the lab's own gate (CalcLabScreen). Back always works.
    return (
      <View style={[styles.root, { paddingTop: insets.top + 10 }]}>
        <View style={styles.header}>
          <Pressable onPress={() => safeGoBack(navigation)} hitSlop={BACK_HIT_SLOP} accessibilityRole="button" accessibilityLabel="Back">
            <Text style={styles.back} maxFontSizeMultiplier={BACK_GLYPH_MAX_SCALE}>‹</Text>
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>{(workflow?.name ?? '').toUpperCase()}</Text>
          </View>
          <AccuracyNote compact variant="calc" />
        </View>
        {tierUnconfirmed ? (
          <View style={styles.scroll}>
            <Text style={styles.caption}>
              {tierReadFailed
                ? 'Couldn’t confirm your membership on this device. Check your connection and reopen the app.'
                : 'Checking your account…'}
            </Text>
          </View>
        ) : (
          <View style={styles.scroll}>
            <Text style={styles.sectionTitle}>WORKFLOWS ARE AN ACADEMY FEATURE</Text>
            <Text style={styles.caption}>
              Calculator workflows — running a guided multi-step sequence, using templates, or building your own — are part of Academy membership. Every individual calculator stays open to browse, with {CALC_WEEKLY_LIMIT} free calculations a week; membership removes that limit.
            </Text>
          </View>
        )}
      </View>
    );
  }

  if (!workflow || !run) {
    // The loading state carries the same header / ‹ Back as the loaded state —
    // gestureEnabled is false app-wide, so without it a screen waiting on the
    // store (or on the resume prompt) had no exit (B-013/B-063).
    return (
      <View style={[styles.root, { paddingTop: insets.top + 10 }]}>
        <View style={styles.header}>
          <Pressable onPress={() => safeGoBack(navigation)} hitSlop={BACK_HIT_SLOP} accessibilityRole="button" accessibilityLabel="Back">
            <Text style={styles.back} maxFontSizeMultiplier={BACK_GLYPH_MAX_SCALE}>‹</Text>
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>{(workflow?.name ?? '').toUpperCase()}</Text>
          </View>
          <AccuracyNote compact variant="calc" />
        </View>
        <View style={styles.scroll}>
          <Text style={styles.caption}>Loading workflow…</Text>
        </View>
      </View>
    );
  }

  const step = idx < n ? workflow.steps[idx] : null;

  return (
    <View style={[styles.root, { paddingTop: insets.top + 10 }]}>
      <ScreenGuideHost regions={false} resetKey={idx < n ? `step${idx}` : 'results'}>
      <ScreenGuideHintAnchor>
      <View style={styles.header}>
        <Pressable onPress={() => safeGoBack(navigation)} hitSlop={BACK_HIT_SLOP} accessibilityRole="button" accessibilityLabel="Back">
          <Text style={styles.back} maxFontSizeMultiplier={BACK_GLYPH_MAX_SCALE}>‹</Text>
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{workflow.name.toUpperCase()}</Text>
          <Text style={styles.subtitle}>
            {idx < n ? `Step ${idx + 1} · ${cur?.resolved?.fn.name ?? ''}` : 'Results'}
          </Text>
        </View>
        <AccuracyNote compact variant="calc" />
        <ScreenGuideKey
          title={workflow.name.toUpperCase()}
          guide={idx < n ? CALC_SCREEN_GUIDES.workflowRun : CALC_SCREEN_GUIDES.workflowResults}
        />
      </View>
      </ScreenGuideHintAnchor>

      {/* Vertical step list — the guided sequence at a glance. */}
      <View style={styles.stepStrip}>
        {workflow.steps.map((s, i) => (
          <Pressable hitSlop={6}
            key={i}
            style={[styles.stepPip, i === 0 && styles.stepPipWide, i === idx && styles.stepPipCurrent, computed[i]?.complete && styles.stepPipDone]}
            onPress={() => goTo(i)}
            accessibilityRole="button"
            accessibilityLabel={`Go to step ${i + 1}, ${stepName(i)}${computed[i]?.complete ? ', complete' : ', incomplete'}`}
          >
            <Text style={[styles.stepPipText, i === idx && styles.stepPipTextCurrent]} maxFontSizeMultiplier={BACK_GLYPH_MAX_SCALE}>{i === 0 ? 'Step 1' : i + 1}</Text>
          </Pressable>
        ))}
        <Pressable hitSlop={6}
          style={[styles.stepPip, styles.stepPipWide, idx >= n && styles.stepPipCurrent]}
          onPress={onFinish}
          accessibilityRole="button"
          accessibilityLabel="Go to results"
        >
          <Text style={[styles.stepPipText, idx >= n && styles.stepPipTextCurrent]} maxFontSizeMultiplier={BACK_GLYPH_MAX_SCALE}>RESULTS</Text>
        </Pressable>
      </View>

      <KeyboardAwareScrollView
        ref={scrollRef}
        contentContainerStyle={[styles.scroll, cardColumn]}
        keyboardShouldPersistTaps="handled"
        bottomOffset={24}
      >
        {recalcText ? <Text style={styles.recalcNote}>↻ {recalcText}</Text> : recalcNote ? <Text style={styles.recalcNote}>↻ {recalcNote}</Text> : null}

        {idx < n && cur ? (
          cur.resolved ? (
            <>
              {/* Saved Project attach row (Phase 4) — only when projects exist. */}
              {projects.length > 0 || attachedProject ? (
                <View style={styles.projectRow}>
                  {attachedProject ? (
                    <>
                      <Text style={styles.projectLabel}>PROJECT · {attachedProject.name.toUpperCase()}</Text>
                      <Pressable style={styles.projectBtn} onPress={() => setProjectPickerOpen((v) => !v)} accessibilityRole="button" accessibilityLabel="Change project">
                        <Text style={styles.projectBtnText}>CHANGE</Text>
                      </Pressable>
                      <Pressable style={styles.projectBtn} onPress={() => attachProject(null)} accessibilityRole="button" accessibilityLabel="Detach project">
                        <Text style={styles.projectBtnText}>✕</Text>
                      </Pressable>
                    </>
                  ) : (
                    <Pressable
                      style={styles.projectBtn}
                      onPress={() => setProjectPickerOpen((v) => !v)}
                      accessibilityRole="button"
                      accessibilityState={{ expanded: projectPickerOpen }}
                      aria-expanded={projectPickerOpen}
                      accessibilityLabel="Use a saved project"
                    >
                      <Text style={styles.projectBtnText}>⛭ USE A SAVED PROJECT</Text>
                    </Pressable>
                  )}
                </View>
              ) : null}
              {projectPickerOpen
                ? projects.map((p) => (
                    <Pressable
                      key={p.id}
                      style={styles.projectPickRow}
                      onPress={() => attachProject(p)}
                      accessibilityRole="button"
                      accessibilityLabel={`Attach project ${p.name}`}
                    >
                      <Text style={styles.projectPickName}>{p.name}</Text>
                      <Text style={styles.caption}>{p.values.map((v) => v.label).join(' · ') || 'no values'}</Text>
                    </Pressable>
                  ))
                : null}

              {step?.note ? <Text style={styles.stepNote}>{step.note}</Text> : null}
              <Text style={styles.caption}>{cur.resolved.ws.name}</Text>

              {/* onLayout records the input panel's position so focusing a
                  field pins it to the top, clear of the keyboard (owner
                  2026-08-07 — same behaviour as the single calculator). */}
              <View style={styles.panel} onLayout={(e) => { inputsYRef.current = e.nativeEvent.layout.y; }}>
                {cur.fields.map((f) => {
                  const b = run.steps[idx]?.inputs[f.key] ?? linkedBound(workflow, idx, f);
                  // (An estimate that no longer fits this step is not labeled as one.)
                  const src = b && !(b.source.kind === 'estimate' && !(f.key in cur.estimates)) ? sourceLabel(b.source, stepName, run.projectName) : null;
                  // Compatible earlier results (matching quantity, numeric only).
                  const sources: { fromStep: number; label: string; index: number; inputKey?: string }[] = [];
                  if (f.quantity !== 'list') {
                    for (let k = 0; k < idx; k++) {
                      // A refused step offers nothing to import (see the live import).
                      if (computed[k]?.result.refused) continue;
                      (computed[k]?.result.outputs ?? []).forEach((o, oi) => {
                        // Honor `chainable: false` (Bug+Hater night J2-01): outputs like TRAVEL PER
        // MILLISECOND share a quantity with DISTANCE but are the wrong physical
        // thing to chain into it — they produced a silently bogus downstream result.
        // chainFits (bug pass 2): the unit must fit too — a kg/m² never fills a µF.
        // And the MEANING (D41): an absorption total never fills a panel's area.
        // And a dB SPL is never offered to a dBA-only input (F2, 2026-11-28).
        if ('value' in o && chainFits(o.label, o.quantity, f, o.meaning) && aliasUnitFits(o.unit, f) && o.chainable !== false && Number.isFinite(o.value)) sources.push({ fromStep: k, label: o.label, index: oi });
                      });
                    }
                    // An earlier step's INPUT that is the same thing (fix-first
                    // 15): a typed distance, temperature or sample rate.
                    for (let k = 0; k < idx; k++) {
                      const ck = computed[k];
                      const fromWs = workflow.steps[k]?.workspaceId;
                      if (!ck || !fromWs) continue;
                      for (const g of ck.fields) {
                        if (ck.carried[g.key] && inputOfferFits(fromWs, g, workflow.steps[idx]?.workspaceId ?? '', f)) sources.push({ fromStep: k, label: g.name, index: -1, inputKey: g.key });
                      }
                    }
                  }
                  // A saved import whose answer no longer fits this input (J5c):
                  // say why the field is empty, offer the answers that DO fit,
                  // and never offer ⟲ RESTORE back to it.
                  const deadImport = b?.source.kind === 'prior-step' && cur.refusedImports.includes(f.key);
                  const isImport = b?.source.kind === 'prior-step' && !deadImport;
                  const canRestore =
                    b?.source.kind === 'override' &&
                    !(b.source.replaced.kind === 'prior-step' && liveImport(computed, b.source.replaced, f)?.fits === false);
                  // A stated ESTIMATE this field may take (round 2, owner
                  // 2026-11-25): offered while the field is empty; once used,
                  // its assumption is printed here in full.
                  const estId = estimateFor(step ?? undefined, cur.resolved?.fn.inputs ?? [], f.key);
                  const onEst = b?.source.kind === 'estimate' && f.key in cur.estimates;
                  const footer = (
                    <View style={styles.srcWrap}>
                      {onEst && b?.source.kind === 'estimate' ? (
                        <Text style={[styles.srcLabel, styles.srcLabelOverride]}>{estimateText(b.source.id, f, b.unitIdx, cur.estimates[f.key])}</Text>
                      ) : deadImport && b?.source.kind === 'prior-step' ? (
                        <Text style={[styles.srcLabel, styles.srcLabelOverride]}>
                          {`${b.source.outputLabel} from step ${b.source.stepIndex + 1} no longer fits this input — type a value.`}
                        </Text>
                      ) : isImport && b?.source.kind === 'prior-step' && (cur.effRaw[f.key] ?? '') === '' && !cur.snapNotes[f.key] ? (
                        // Nothing to carry yet: say so, never a blank with a source badge.
                        <Text style={[styles.srcLabel, styles.srcLabelOverride]}>
                          {waitingText(b.source, answeredInWords(computed, b.source), f.meaning === 'number:awg' ? 'gauge' : 'value')}
                        </Text>
                      ) : src ? (
                        <Text style={[styles.srcLabel, b?.source.kind === 'override' && styles.srcLabelOverride]}>
                          {b?.source.kind === 'prior-step' && carriesEstimate(b.source) ? `${src} (estimate)` : src}
                        </Text>
                      ) : null}
                      {isImport && cur.snapNotes[f.key] ? (
                        <Text style={[styles.srcLabel, styles.srcLabelOverride]}>{cur.snapNotes[f.key]}</Text>
                      ) : null}
                      {estId && !onEst && !isImport && (cur.effRaw[f.key] ?? '') === '' ? (
                        <Pressable style={styles.srcBtn} onPress={() => applyEstimate(f, estId)} accessibilityRole="button" accessibilityLabel={`${f.name}: I don’t know it. Use an estimate for a typical untreated room`}>
                          <Text style={styles.srcBtnText}>{estimateButton(estId)}</Text>
                        </Pressable>
                      ) : null}
                      {canRestore ? (
                        <Pressable style={styles.srcBtn} onPress={() => restoreImport(f)} accessibilityRole="button" accessibilityLabel={`Restore the imported value for ${f.name}`}>
                          <Text style={styles.srcBtnText}>⟲ RESTORE IMPORT</Text>
                        </Pressable>
                      ) : null}
                      {!isImport
                        ? sources.slice(0, 4).map((s) => (
                            <Pressable
                              key={`${s.fromStep}-${s.inputKey ?? ''}-${s.label}`}
                              style={styles.srcBtn}
                              onPress={() => importFrom(f, s.fromStep, s.label, s.index, s.inputKey)}
                              accessibilityRole="button"
                              accessibilityLabel={`Use ${s.label} from step ${s.fromStep + 1}`}
                            >
                              <Text style={styles.srcBtnText}>⤵ USE {s.label.toUpperCase()} (STEP {s.fromStep + 1})</Text>
                            </Pressable>
                          ))
                        : null}
                      {/* Compatible values from the attached project (Phase 4).
                          Kind + unit only (D41): a project value carries no
                          meaning tag — the learner named it, and the button
                          shows that name. */}
                      {!isImport && attachedProject && f.quantity !== 'list'
                        ? attachedProject.values
                            // A project value keeps no unit: never into a dBA-only input (F2).
                            .filter((v) => unitFits(v.label, v.quantity, f) && aliasUnitFits(undefined, f))
                            .slice(0, 4)
                            .map((v) => (
                              <Pressable
                                key={`prj-${v.label}`}
                                style={[styles.srcBtn, styles.srcBtnProject]}
                                onPress={() => importFromProject(f, v)}
                                accessibilityRole="button"
                                accessibilityLabel={`Use ${v.label} from the ${attachedProject.name} project`}
                              >
                                <Text style={[styles.srcBtnText, styles.srcBtnTextProject]}>⤵ USE {v.label.toUpperCase()} (PROJECT)</Text>
                              </Pressable>
                            ))
                        : null}
                    </View>
                  );
                  return (
                    <FieldRow
                      key={f.key}
                      field={f}
                      raw={cur.effRaw[f.key] ?? ''}
                      unitIdx={b?.unitIdx ?? defaultUnitIdx(f)}
                      onText={(t) => onEditField(f, t)}
                      onCycleUnit={() => onCycleUnit(f)}
                      onFocus={pinInputs}
                      footer={footer}
                    />
                  );
                })}

                {/* Answer — same destination-first grammar as the calculators. */}
                <View style={styles.resultPanel}>
                  <Text style={styles.resultEyebrow}>YOUR ANSWER — {cur.resolved.fn.name.toUpperCase()}</Text>
                  {/* An answer resting on a stated ESTIMATE says so (round 2, 2026-11-25). */}
                  {cur.complete && (markedAt(idx)?.size ?? 0) > 0 ? (
                    <Text style={styles.resultNote}>
                      <Text style={[styles.resultLabel, styles.estimateTag]}>ESTIMATE  </Text>
                      {estimateResultText(estimateOf.get(idx) ?? idx, idx)}
                    </Text>
                  ) : null}
                  {!cur.complete ? (
                    cur.result.computeError ? (
                      <Text style={styles.warnText}>
                        {cur.result.negativeField
                          ? `⚠ ${cur.result.negativeField} can’t be negative — enter a positive value.`
                          : cur.result.inputError
                            ? `⚠ ${cur.result.inputError}`
                            : '⚠ These values don’t produce a valid result — check for zeros or reversed inputs.'}
                      </Text>
                    ) : cur.result.refused ? (
                      // The refusal's own words — the step stays incomplete.
                      refusalRows(cur.result.outputs).map((o, oi) => (
                        <Text key={`${o.label}#${oi}`} style={styles.resultNote}>
                          <Text style={styles.resultLabel}>{o.label}  </Text>
                          {o.text}
                        </Text>
                      ))
                    ) : (
                      <Text style={styles.caption}>Fill in the values above to calculate.</Text>
                    )
                  ) : (
                    // Keys by label+index (as CalcWorkspaceScreen, QA night
                    // 2026-09-01): duplicate output labels collided here too.
                    cur.result.outputs.map((o, oi) =>
                      'value' in o ? (
                        // Only a value with another unit to show is a control
                        // (as CalcWorkspaceScreen): a one-unit value (dB, °, ×,
                        // samples) has nothing to change.
                        outputUnits(o.quantity, o.unit).length > 1 ? (
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={`${o.label} ${formatOutput(o, 4, outUnit[`${idx}:${o.label}`] ?? 0)} — tap to change the display unit`}
                            key={`${o.label}#${oi}`}
                            style={styles.resultRow}
                            onPress={() => setOutUnit((m) => ({ ...m, [`${idx}:${o.label}`]: (m[`${idx}:${o.label}`] ?? 0) + 1 }))}
                          >
                            <Text style={styles.resultLabel}>{o.label}</Text>
                            <Text style={styles.resultValue}>{formatOutput(o, 4, outUnit[`${idx}:${o.label}`] ?? 0)} ⇄</Text>
                          </Pressable>
                        ) : (
                          <View key={`${o.label}#${oi}`} style={styles.resultRow}>
                            <Text style={styles.resultLabel}>{o.label}</Text>
                            <Text style={styles.resultValue}>{formatOutput(o, 4, 0)}</Text>
                          </View>
                        )
                      ) : (
                        <Text key={`${o.label}#${oi}`} style={styles.resultNote}>
                          <Text style={styles.resultLabel}>{o.label}  </Text>
                          {o.text}
                        </Text>
                      ),
                    )
                  )}
                </View>
              </View>

              <Text style={styles.formula}>FORMULA   {cur.resolved.fn.formula}</Text>
            </>
          ) : (
            <Text style={styles.warnText}>⚠ This step’s calculator is unavailable and was skipped.</Text>
          )
        ) : summary ? (
          <>
            {/* RESULTS — the shared professional report card (captured for
                SHARE AS IMAGE; every interactive control lives OUTSIDE it). */}
            <ReportCard ref={shareRef} report={buildReportFromSummary(summary)} />

            {/* User notes — typed here (outside the capture), rendered into the
                card + shared text + saved result. */}
            <Text style={styles.sectionTitle}>YOUR NOTES</Text>
            <TextInput
              style={styles.notesInput}
              value={run.notes ?? ''}
              onChangeText={(t) => {
                setRun((r) => (r ? { ...r, notes: t } : r));
                // The saved copy no longer matches — re-arm SAVE rather than
                // keep claiming SAVED ✓ over notes that were never stored.
                setResultSaved(false);
              }}
              placeholder="Optional notes saved and shared with this result"
              placeholderTextColor="#4c4d55"
              multiline
              accessibilityLabel="Notes for this result"
            />

            <View style={styles.actionRow}>
              <ActionBtn label={resultSaved ? 'SAVED ✓' : 'SAVE RESULT'} onPress={() => void saveResult()} />
              <ActionBtn label="SHARE AS TEXT" onPress={shareText} />
              {/* Only rendered when the native capture modules are in this build. */}
              {shareImage.isAvailable() ? <ActionBtn label="SHARE AS IMAGE" onPress={() => void shareAsImage()} /> : null}
              <ActionBtn
                label="START AGAIN"
                onPress={() => {
                  setResultSaved(false);
                  showNote(null);
                  setRun({
                    id: Crypto.randomUUID(),
                    workflowId: workflow.id,
                    workflowName: workflow.name,
                    startedAt: new Date().toISOString(),
                    stepIndex: 0,
                    steps: workflow.steps.map(() => ({ inputs: {}, stale: false })),
                  });
                }}
              />
            </View>
          </>
        ) : null}
      </KeyboardAwareScrollView>

      {/* Progress controls — pinned at the bottom. */}
      {idx < n ? (
        <View style={[styles.navBar, { paddingBottom: insets.bottom + 10 }]}>
          <NavBtn label="‹ PREVIOUS" disabled={idx === 0} onPress={() => goTo(idx - 1)} />
          {/* Each answer says what happened (evening hunt 2): a blank run writes
              nothing, and a failed write used to show nothing at all. A save
              fenced by an account wipe stays silent — it is the next person's
              screen. */}
          {limits.canResume ? (
            <NavBtn
              label="SAVE"
              onPress={() =>
                void persist().then((ok) => {
                  setRecalc(null); // SAVE's answer replaces the ↻ note
                  if (ok === 'blank') setRecalcNote('Nothing to save yet — enter a value first.');
                  else if (ok) setRecalcNote('Progress saved.');
                  else if (storeGenRef.current === workflowGeneration()) notify('Save failed', 'Your progress could not be saved. Try again.');
                })
              }
            />
          ) : null}
          {idx < n - 1 ? (
            <NavBtn label="CONTINUE ›" primary onPress={() => goTo(idx + 1)} />
          ) : (
            <NavBtn label="FINISH ✓" primary onPress={onFinish} />
          )}
        </View>
      ) : null}
      </ScreenGuideHost>
    </View>
  );
}

function NavBtn({ label, onPress, disabled, primary }: { label: string; onPress: () => void; disabled?: boolean; primary?: boolean }) {
  return (
    <Pressable
      style={[styles.navBtn, primary && styles.navBtnPrimary, disabled && styles.navBtnDisabled]}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      aria-disabled={!!disabled}
      accessibilityLabel={label}
    >
      <Text style={[styles.navBtnText, primary && styles.navBtnTextPrimary]}>{label}</Text>
    </Pressable>
  );
}

function ActionBtn({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable style={styles.actionBtn} onPress={onPress} accessibilityRole="button" accessibilityLabel={label}>
      <Text style={styles.actionText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.screenBg },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingBottom: 6 },
  back: { fontFamily: fonts.oswaldSemiBold, fontSize: 30, color: colors.textSub, marginTop: -4, paddingRight: 2 },
  title: { fontFamily: fonts.oswaldSemiBold, fontSize: 16, letterSpacing: 1.2, color: colors.textPrimary },
  subtitle: { fontFamily: fonts.barlowRegular, fontSize: 12.5, color: colors.textSub, marginTop: 1 },
  scroll: { padding: 16, paddingBottom: 24, gap: 10 },
  caption: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17, color: colors.textSub, paddingHorizontal: 0 },

  stepStrip: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingHorizontal: 16, paddingBottom: 8, alignItems: 'center' },
  // Fixed 34-pt height: the pip labels are capped like the back glyph
  // (rulings fix 2026-12-02, toddler H7) so the largest text cannot clip them.
  stepPip: {
    minWidth: 34,
    height: 34,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#3a3a3a',
    backgroundColor: '#161616',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  stepPipWide: { paddingHorizontal: 10 },
  stepPipCurrent: { borderColor: colors.amber, backgroundColor: '#1d180d' },
  stepPipDone: { borderColor: 'rgba(55,224,95,.55)' },
  stepPipText: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 0.8, color: colors.textSub },
  stepPipTextCurrent: { color: colors.amber },

  stepNote: { fontFamily: fonts.barlowMedium, fontSize: 13.5, lineHeight: 19, color: colors.textSecondary },
  recalcNote: { fontFamily: fonts.barlowMedium, fontSize: 12.5, lineHeight: 17, color: '#5bff85' },

  panel: { gap: 10, borderRadius: 10, borderWidth: 1, borderColor: '#26262c', backgroundColor: '#131316', padding: 12 },
  srcWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' },
  srcLabel: { fontFamily: fonts.barlowRegular, fontSize: 12, color: '#7fa8ff' },
  srcLabelOverride: { color: colors.amber },
  srcBtn: { alignSelf: 'flex-start', borderRadius: 7, borderWidth: 1, borderColor: '#245a34', backgroundColor: '#10241a', paddingHorizontal: 9, paddingVertical: 5 },
  srcBtnText: { fontFamily: fonts.oswaldSemiBold, fontSize: 10.5, letterSpacing: 0.8, color: '#5bff85' },
  // Project sources — blue family so they read distinct from step imports.
  srcBtnProject: { borderColor: '#2a3f66', backgroundColor: '#0f1626' },
  srcBtnTextProject: { color: '#7fa8ff' },
  projectRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  projectLabel: { flex: 1, fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 1, color: '#7fa8ff' },
  projectBtn: { borderRadius: 7, borderWidth: 1, borderColor: '#2a3f66', backgroundColor: '#0f1626', paddingHorizontal: 10, paddingVertical: 6 },
  projectBtnText: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 0.8, color: '#7fa8ff' },
  projectPickRow: { borderRadius: 8, borderWidth: 1, borderColor: '#26262c', backgroundColor: '#101014', padding: 10, gap: 2 },
  projectPickName: { fontFamily: fonts.oswaldMedium, fontSize: 13.5, color: colors.textPrimary },

  resultPanel: { borderRadius: 8, borderWidth: 1, borderColor: 'rgba(255,198,77,.4)', backgroundColor: '#17140c', padding: 10, gap: 6 },
  resultEyebrow: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 1.2, color: colors.amber },
  resultRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  resultLabel: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 0.9, color: colors.textSecondary, flexShrink: 1 },
  resultValue: { fontFamily: fonts.oswaldMedium, fontSize: 19, letterSpacing: 0.4, color: colors.amber },
  resultNote: { fontFamily: fonts.barlowRegular, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
  estimateTag: { color: colors.amber },
  warnText: { fontFamily: fonts.barlowMedium, fontSize: 12.5, lineHeight: 17, color: '#ff9b8f' },
  formula: { fontFamily: fonts.mono, fontSize: 13, color: colors.textPrimary },

  sectionTitle: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, letterSpacing: 1.4, color: colors.amber, marginTop: 6 },
  // Branded share card — solid background so the captured PNG isn't transparent.
  shareCard: { backgroundColor: colors.screenBg, gap: 10, paddingVertical: 4 },
  brandHead: { fontFamily: fonts.oswaldSemiBold, fontSize: 14, letterSpacing: 2, color: colors.amber, textAlign: 'center' },
  brandSub: { fontFamily: fonts.barlowRegular, fontSize: 12.5, color: colors.textSub, textAlign: 'center', marginTop: -4 },
  notesInput: {
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#45495a',
    backgroundColor: '#22242e',
    color: colors.textPrimary,
    fontFamily: fonts.barlowRegular,
    fontSize: 14,
    paddingHorizontal: 10,
    paddingVertical: 9,
    minHeight: 60,
    textAlignVertical: 'top',
  },
  sumRow: { flexDirection: 'row', gap: 10, borderRadius: 8, borderWidth: 1, borderColor: '#1f1f24', backgroundColor: '#101014', padding: 10 },
  sumLabel: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 0.8, color: colors.textSecondary, width: 120 },
  sumValue: { fontFamily: fonts.mono, fontSize: 14, color: colors.textPrimary },
  sumResult: { fontFamily: fonts.oswaldMedium, fontSize: 16, color: colors.amber },
  sumWarn: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 18, color: colors.amber },
  actionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  actionBtn: { borderRadius: 8, borderWidth: 1, borderColor: '#3a3a3a', backgroundColor: '#161616', paddingHorizontal: 12, paddingVertical: 10 },
  actionText: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1, color: colors.textSecondary },

  navBar: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#1e1e22', backgroundColor: colors.screenBg },
  navBtn: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#3a3a3a',
    backgroundColor: '#161616',
    paddingVertical: 13,
    alignItems: 'center',
  },
  navBtnPrimary: { borderColor: 'rgba(55,224,95,.6)', backgroundColor: '#0c2012' },
  navBtnDisabled: { opacity: 0.4 },
  navBtnText: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, letterSpacing: 1, color: colors.textSecondary },
  navBtnTextPrimary: { color: colors.green },
});
