/**
 * CalcWorkflowEditScreen — the workflow BUILDER (Phase 2, owner spec
 * 2026-08-06). Name + optional description, add calculators from a searchable
 * picker, reorder with accessible ▲ / ▼ controls (no drag dependency), remove
 * steps, short per-step instructions, save. Deliberately a simple vertical
 * list — never a node editor.
 */
import { memo, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as Crypto from 'expo-crypto';
import { BACK_GLYPH_MAX_SCALE, colors, fonts } from '../../../theme/tokens';
import { confirmDialog, notify } from '../../../lib/confirm';
import type { RootStackParamList } from '../../../navigation/types';
import { useEntitlement } from '../../../features/commercial/EntitlementProvider';
import { useTier } from '../../../features/commercial/useTier';
import type { Workflow, WorkflowStep } from './workflowModel';
import { workflowLimitsFor } from './workflowModel';
import { workflowGeneration, workflowListUnreadable, workflowStore } from './workflowStore';
import { listCalculators, resolveStep, type CatalogEntry } from './workflowCatalog';
import { reindexCarry } from './workflowCarry';
// Tablet (owner 2026-09-29): a page of rows/cards - capped at the card column
// and centred instead of stretching rows 990 pt wide. No-op on a phone.
import { cardColumn } from '../../../theme/readingColumn';
import { safeGoBack } from '../../../lib/safeGoBack';
// Screen Guide (2026-10-31): the header ⓘ "this screen, explained".
import { ScreenGuideHintAnchor, ScreenGuideHost, ScreenGuideKey } from '../../../features/lab/screenGuide';
import { CALC_SCREEN_GUIDES } from './calcScreenGuides';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const WORKFLOW_UNREADABLE =
  'This workflow couldn’t be read just now. It isn’t lost — go back and open it again in a moment.';
const WORKFLOW_MISSING = 'This workflow isn’t on this device anymore. It may have been deleted. Go back and pick another one.';

export function CalcWorkflowEditScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteProp<RootStackParamList, 'CalcWorkflowEdit'>>();
  const editingId = route.params?.id;
  const { entitlement, resolved, tierKnown, tierReadFailed } = useEntitlement();
  // A failed membership read (no remembered tier) reads 'guest' on the
  // resolved-based tier (tier sweep 2026-10-03): the save still refuses, but
  // with the honest words, never the membership sell (CalcLabScreen rule).
  const tier = useTier();
  const tierUnconfirmed = tier === 'guest' && !tierKnown;

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [steps, setSteps] = useState<WorkflowStep[]>([]);
  const [createdAt, setCreatedAt] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [dirty, setDirty] = useState(false);
  // EDIT over a workflow that was never read (tidy hunt 5, 2026-10-03): a
  // failed read used to open a BLANK form without a word, and its SAVE wrote
  // that blank form over the stored workflow. Only a 'loaded' edit may save.
  const [load, setLoad] = useState<'loading' | 'loaded' | 'unreadable' | 'missing'>(editingId ? 'loading' : 'loaded');
  // Bug hunt 2026-09-29: a double SAVE ran two upserts and two goBack()s (the
  // second popped the screen underneath). `savingRef` admits one save at a
  // time; `leavingRef` lets a saved or confirmed-discard exit past the
  // unsaved-changes guard below.
  const savingRef = useRef(false);
  const leavingRef = useRef(false);
  // The account this editor's steps belong to (night bug pass 3, 2026-10-01):
  // a SAVE landing after a sign-out wipe is dropped, never written for the next person.
  const storeGenRef = useRef(workflowGeneration());

  // Unsaved-changes guard for EVERY back — the header ‹, Android hardware BACK
  // and the iOS swipe (bug hunt 2026-09-29: only the header ‹ asked, so
  // hardware BACK silently threw the edits away). Only back/pop actions are
  // held; a navigation reset (sign-out) is never blocked behind a dialog.
  useEffect(() => {
    const unsub = navigation.addListener('beforeRemove', (e) => {
      if (!dirty || leavingRef.current) return;
      const t = e.data.action.type;
      if (t !== 'GO_BACK' && t !== 'POP') return;
      e.preventDefault();
      confirmDialog(
        'Discard changes?',
        'This workflow has unsaved changes.',
        'Discard',
        () => {
          leavingRef.current = true;
          navigation.dispatch(e.data.action);
        },
        { cancelText: 'Keep editing', destructive: true },
      );
    });
    return unsub;
  }, [navigation, dirty]);

  // Load the workflow being edited (new = blank).
  useEffect(() => {
    if (!editingId) return;
    // Only the CURRENT workflow's load may fill the form (pattern hunt P2/P11,
    // 2026-10-02): new params or an unmount retire this read.
    let alive = true;
    setLoad('loading');
    void workflowStore
      .listWorkflows()
      .then((list) => {
        if (!alive) return;
        if (workflowListUnreadable(list)) {
          setLoad('unreadable');
          return;
        }
        const w = list.find((x) => x.id === editingId);
        if (!w) {
          setLoad('missing');
          return;
        }
        setName(w.name);
        setDescription(w.description ?? '');
        setSteps(w.steps);
        setCreatedAt(w.createdAt);
        setLoad('loaded');
      })
      .catch(() => {
        if (alive) setLoad('unreadable');
      });
    return () => {
      alive = false;
    };
  }, [editingId]);

  const catalog = useMemo(listCalculators, []);
  // The picker lists all ~160 calculators. Filter on a DEFERRED copy of the
  // search (perf hunt 2026-10-03) so each keystroke lands in the box at once
  // and the list catches up behind it, instead of the box waiting on a
  // rebuild of every row.
  const deferredSearch = useDeferredValue(search);
  const filtered = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    if (!q) return catalog;
    return catalog.filter(
      (c) =>
        c.fnName.toLowerCase().includes(q) ||
        c.workspaceName.toLowerCase().includes(q) ||
        c.sectionTitle.toLowerCase().includes(q),
    );
  }, [catalog, deferredSearch]);

  // ▲ / ▼ / ✕ and the notes all pass here: a customized copy's carried
  // values follow their source steps (round 2, 2026-11-25) — renumbered, or
  // dropped once the source is gone or no longer comes first.
  const mutate = (fn: (s: WorkflowStep[]) => WorkflowStep[]) => {
    setSteps((s) => reindexCarry(s, fn(s)));
    setDirty(true);
  };
  // Stable (setters only) so the memoised picker rows below skip re-rendering
  // while the name, description or search box is typed into.
  const addStep = useCallback((c: CatalogEntry) => {
    setSteps((s) => [...s, { workspaceId: c.workspaceId, fnKey: c.fnKey }]);
    setDirty(true);
    setPickerOpen(false);
    setSearch('');
  }, []);
  // By the step itself, not its index (night bug pass 2, 2026-10-01) — same
  // trap as ✕ below: a double-tapped ▲ carried index i twice, so the second
  // swap put the step straight back where it started.
  const move = (step: WorkflowStep, dir: -1 | 1) => {
    mutate((s) => {
      const i = s.indexOf(step);
      if (i < 0) return s;
      const j = i + dir;
      if (j < 0 || j >= s.length) return s;
      const next = [...s];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  };
  // By the step itself, not its index (bug pass 2026-10-01): two taps on ✕
  // in one frame both carried index i, so the second removed the NEXT step too.
  const removeStep = (step: WorkflowStep) => mutate((s) => s.filter((x) => x !== step));
  const setNote = (i: number, note: string) =>
    mutate((s) => s.map((st, k) => (k === i ? { ...st, note: note || undefined } : st)));

  const onSave = async () => {
    if (savingRef.current) return;
    savingRef.current = true;
    try {
      await saveOnce();
    } finally {
      // Stay latched once saved: the screen is on its way out, and a new
      // workflow re-saved here would get a second id — a duplicate.
      if (!leavingRef.current) savingRef.current = false;
    }
  };

  const saveOnce = async () => {
    // Never SAVE over a workflow this screen did not read (tidy hunt 5).
    if (editingId && load !== 'loaded') {
      if (load === 'loading') notify('One moment', 'Still opening this workflow. Tap SAVE again in a moment.');
      else if (load === 'missing') notify('Workflow not found', WORKFLOW_MISSING);
      else notify('Not saved', WORKFLOW_UNREADABLE);
      return;
    }
    // Defense in depth (owner 2026-08-06): creating a custom workflow is
    // Academy-only — even if this screen is reached some other way, the save
    // itself refuses. Editing an already-saved workflow is unaffected.
    // notify / confirmDialog, not Alert.alert: RN-web's Alert is a no-op, so
    // these notices were silent on the web preview (B-018/B-062).
    // workflowLimitsFor: the 'anonymous' boot row would refuse a member's save
    // until the entitlement read landed (roll-out 2026-09-11).
    // Not before the tier is known (night bug pass 3, 2026-10-01): pre-resolve
    // the limits are the academy row, so a free account's NEW workflow saved.
    if (!editingId && !resolved) {
      notify('One moment', 'Still checking your account. Tap SAVE again in a moment.');
      return;
    }
    if (!editingId && tierUnconfirmed) {
      notify(
        tierReadFailed ? 'Membership not confirmed' : 'One moment',
        tierReadFailed
          ? 'Couldn’t confirm your membership on this device. Check your connection and reopen the app.'
          : 'Still checking your account. Tap SAVE again in a moment.',
      );
      return;
    }
    if (!editingId && workflowLimitsFor(entitlement, resolved).savedWorkflows === 0) {
      notify(
        'Building workflows is part of membership',
        'Building your own calculator workflows is part of Academy membership.',
      );
      return;
    }
    const trimmed = name.trim();
    if (!trimmed) {
      notify('Name the workflow', 'Give the workflow a name before saving.');
      return;
    }
    if (steps.length === 0) {
      notify('Add a calculator', 'A workflow needs at least one calculator step.');
      return;
    }
    const now = new Date().toISOString();
    const w: Workflow = {
      id: editingId ?? Crypto.randomUUID(),
      name: trimmed,
      description: description.trim() || undefined,
      steps,
      createdAt: createdAt ?? now,
      updatedAt: now,
    };
    const ok = await workflowStore.saveWorkflow(w, storeGenRef.current);
    if (!ok) {
      // Fenced by an account wipe (night bug pass 3): no popup for the next person.
      if (storeGenRef.current === workflowGeneration()) notify('Save failed', 'The workflow could not be saved. Try again.');
      return;
    }
    leavingRef.current = true; // saved — nothing to discard on the way out
    safeGoBack(navigation);
  };

  // The beforeRemove guard above asks "Discard changes?" when dirty.
  const onBack = () => safeGoBack(navigation);

  return (
    <View style={[styles.root, { paddingTop: insets.top + 10 }]}>
      <ScreenGuideHost regions={false}>
      <ScreenGuideHintAnchor>
      <View style={styles.header}>
        <Pressable onPress={onBack} hitSlop={10} accessibilityRole="button" accessibilityLabel="Back">
          <Text style={styles.back} maxFontSizeMultiplier={BACK_GLYPH_MAX_SCALE}>‹</Text>
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{editingId ? 'EDIT WORKFLOW' : 'NEW WORKFLOW'}</Text>
          <Text style={styles.subtitle}>Build a guided calculator sequence</Text>
        </View>
        <Pressable style={styles.saveBtn} onPress={() => void onSave()} accessibilityRole="button" accessibilityLabel="Save workflow">
          <Text style={styles.saveBtnText}>SAVE</Text>
        </Pressable>
        <ScreenGuideKey title={editingId ? 'EDIT WORKFLOW' : 'NEW WORKFLOW'} guide={CALC_SCREEN_GUIDES.workflowEdit} />
      </View>
      </ScreenGuideHintAnchor>

      {load !== 'loaded' ? (
        <View style={[styles.scroll, cardColumn]}>
          <Text style={styles.caption}>
            {load === 'loading' ? 'Opening workflow…' : load === 'missing' ? WORKFLOW_MISSING : WORKFLOW_UNREADABLE}
          </Text>
        </View>
      ) : (
      <ScrollView contentContainerStyle={[styles.scroll, cardColumn, { paddingBottom: 40 + insets.bottom }]} keyboardShouldPersistTaps="handled">
        <Text style={styles.fieldLabel}>WORKFLOW NAME</Text>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={(t) => {
            setName(t);
            setDirty(true);
          }}
          placeholder="e.g. Delay Speaker Setup"
          placeholderTextColor="#4c4d55"
          accessibilityLabel="Workflow name"
        />
        <Text style={styles.fieldLabel}>DESCRIPTION (OPTIONAL)</Text>
        <TextInput
          style={styles.input}
          value={description}
          onChangeText={(t) => {
            setDescription(t);
            setDirty(true);
          }}
          placeholder="What this sequence is for"
          placeholderTextColor="#4c4d55"
          accessibilityLabel="Workflow description"
        />

        <Text style={styles.fieldLabel}>STEPS · {steps.length}</Text>
        {steps.length === 0 ? (
          <Text style={styles.caption}>No calculators yet — add the first one below.</Text>
        ) : (
          steps.map((s, i) => {
            const r = resolveStep(s);
            return (
              <View key={`${s.workspaceId}-${s.fnKey}-${i}`} style={styles.stepCard}>
                <View style={styles.stepHead}>
                  <Text style={styles.stepNum}>{i + 1}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.stepName}>{r ? r.fn.name : 'Unavailable calculator'}</Text>
                    <Text style={styles.stepWs}>{r ? r.ws.name : `${s.workspaceId} · ${s.fnKey}`}</Text>
                  </View>
                  <View style={styles.stepBtns}>
                    <StepBtn label="▲" a11y={`Move step ${i + 1} up`} disabled={i === 0} onPress={() => move(s, -1)} />
                    <StepBtn label="▼" a11y={`Move step ${i + 1} down`} disabled={i === steps.length - 1} onPress={() => move(s, 1)} />
                    <StepBtn label="✕" a11y={`Remove step ${i + 1}`} onPress={() => removeStep(s)} danger />
                  </View>
                </View>
                <TextInput
                  style={styles.noteInput}
                  value={s.note ?? ''}
                  onChangeText={(t) => setNote(i, t)}
                  placeholder="Short instruction for this step (optional)"
                  placeholderTextColor="#4c4d55"
                  accessibilityLabel={`Instruction for step ${i + 1}`}
                />
              </View>
            );
          })
        )}

        <Pressable
          style={styles.addBtn}
          onPress={() => setPickerOpen((v) => !v)}
          accessibilityRole="button"
          accessibilityState={{ expanded: pickerOpen }}
          aria-expanded={pickerOpen}
          accessibilityLabel="Add calculator"
        >
          <Text style={styles.addBtnText}>{pickerOpen ? '▾ ADD CALCULATOR' : '＋ ADD CALCULATOR'}</Text>
        </Pressable>

        {pickerOpen ? (
          <View style={styles.picker}>
            <TextInput
              style={styles.input}
              value={search}
              onChangeText={setSearch}
              placeholder="Search calculators"
              placeholderTextColor="#4c4d55"
              autoCorrect={false}
              accessibilityLabel="Search calculators"
            />
            {filtered.map((c) => (
              <PickRow key={`${c.workspaceId}-${c.fnKey}`} c={c} onAdd={addStep} />
            ))}
            {filtered.length === 0 ? <Text style={styles.caption}>No calculators match “{deferredSearch.trim()}”.</Text> : null}
          </View>
        ) : null}
      </ScrollView>
      )}
      </ScreenGuideHost>
    </View>
  );
}

/** One calculator in the ADD CALCULATOR picker — memoised (perf hunt
 *  2026-10-03): ~160 of these are on screen while the picker is open, and every
 *  keystroke in the name, description or search box re-rendered all of them. */
const PickRow = memo(function PickRow({ c, onAdd }: { c: CatalogEntry; onAdd: (c: CatalogEntry) => void }) {
  return (
    <Pressable
      style={styles.pickRow}
      onPress={() => onAdd(c)}
      accessibilityRole="button"
      accessibilityLabel={`Add ${c.fnName} from ${c.workspaceName}`}
    >
      <Text style={styles.pickName}>{c.fnName}</Text>
      <Text style={styles.pickWs}>{c.workspaceName} · {c.sectionTitle}</Text>
    </Pressable>
  );
});

function StepBtn({ label, a11y, onPress, disabled, danger }: { label: string; a11y: string; onPress: () => void; disabled?: boolean; danger?: boolean }) {
  return (
    <Pressable
      style={[styles.stepBtn, danger && styles.stepBtnDanger, disabled && styles.stepBtnDisabled]}
      onPress={onPress}
      disabled={disabled}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      aria-disabled={!!disabled}
      accessibilityLabel={a11y}
    >
      {/* ▲ ▼ ✕ in a fixed 34-pt key: capped like the back glyph (rulings fix
          2026-12-02, toddler H7) so the largest text size cannot clip them. */}
      <Text style={[styles.stepBtnText, danger && styles.stepBtnTextDanger]} maxFontSizeMultiplier={BACK_GLYPH_MAX_SCALE}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.screenBg },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingBottom: 8 },
  back: { fontFamily: fonts.oswaldSemiBold, fontSize: 30, color: colors.textSub, marginTop: -4, paddingRight: 2 },
  title: { fontFamily: fonts.oswaldSemiBold, fontSize: 16, letterSpacing: 1.2, color: colors.textPrimary },
  subtitle: { fontFamily: fonts.barlowRegular, fontSize: 12.5, color: colors.textSub, marginTop: 1 },
  saveBtn: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(55,224,95,.6)',
    backgroundColor: '#0c2012',
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  saveBtnText: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.2, color: colors.green },
  scroll: { padding: 16, paddingBottom: 40, gap: 8 },
  fieldLabel: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 1.4, color: colors.amber, marginTop: 6 },
  caption: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17, color: colors.textSub },
  input: {
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#45495a',
    backgroundColor: '#22242e',
    color: colors.textPrimary,
    fontFamily: fonts.barlowMedium,
    fontSize: 15,
    paddingHorizontal: 10,
    paddingVertical: 9,
  },
  stepCard: { borderRadius: 10, borderWidth: 1, borderColor: '#26262c', backgroundColor: '#131316', padding: 10, gap: 8 },
  stepHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stepNum: { fontFamily: fonts.mono, fontSize: 15, color: colors.amber, width: 20, textAlign: 'center' },
  stepName: { fontFamily: fonts.oswaldMedium, fontSize: 14, letterSpacing: 0.3, color: colors.textPrimary },
  stepWs: { fontFamily: fonts.barlowRegular, fontSize: 12, color: colors.textSub, marginTop: 1 },
  stepBtns: { flexDirection: 'row', gap: 6 },
  stepBtn: {
    width: 34,
    height: 34,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: '#3a3a3a',
    backgroundColor: '#161616',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnDanger: { borderColor: 'rgba(255,75,58,.5)', backgroundColor: '#1c0f0d' },
  stepBtnDisabled: { opacity: 0.35 },
  stepBtnText: { fontFamily: fonts.oswaldSemiBold, fontSize: 14, color: colors.textSecondary },
  stepBtnTextDanger: { color: '#ff8d7a' },
  noteInput: {
    borderRadius: 7,
    borderWidth: 1,
    borderColor: '#2c2c33',
    backgroundColor: '#17171c',
    color: colors.textSecondary,
    fontFamily: fonts.barlowRegular,
    fontSize: 13,
    paddingHorizontal: 9,
    paddingVertical: 7,
  },
  addBtn: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(55,224,95,.5)',
    backgroundColor: '#0d1710',
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  addBtnText: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, letterSpacing: 1.2, color: colors.green },
  picker: { gap: 6 },
  pickRow: { borderRadius: 8, borderWidth: 1, borderColor: '#26262c', backgroundColor: '#101014', padding: 10, gap: 2 },
  pickName: { fontFamily: fonts.oswaldMedium, fontSize: 13.5, color: colors.textPrimary },
  pickWs: { fontFamily: fonts.barlowRegular, fontSize: 12, color: colors.textSub },
});
