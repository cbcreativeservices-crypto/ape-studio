/**
 * CalcProjectsScreen — Saved Projects (Phase 4, owner spec 2026-08-06).
 *
 * A project is a LIGHTWEIGHT reusable collection of named values ("Church
 * Sanctuary", "Studio A"…): each value carries a label, a QuantityKind and a
 * base-unit number, so workflows can offer it to any compatible input.
 * Updating a project is always a deliberate action on THIS screen — runs never
 * write back into a project.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as Crypto from 'expo-crypto';
import { BACK_GLYPH_MAX_SCALE, colors, fonts } from '../../../theme/tokens';
import { afterDialogCloses, confirmDialog, notify } from '../../../lib/confirm';
import type { RootStackParamList } from '../../../navigation/types';
import { useEntitlement } from '../../../features/commercial/EntitlementProvider';
import { useTier } from '../../../features/commercial/useTier';
import { fmtCarried, parseQuantity, projectValueProblem, unitsFor, type QuantityKind } from './calcUnits';
import { calcKeyboard } from './calcPanel';
import type { Project } from './workflowModel';
import { workflowLimitsFor } from './workflowModel';
import { workflowGeneration, workflowListUnreadable, workflowStore } from './workflowStore';
// Tablet (owner 2026-09-29): a page of rows/cards - capped at the card column
// and centred instead of stretching rows 990 pt wide. No-op on a phone.
import { cardColumn } from '../../../theme/readingColumn';
import { useWideOnTablet } from '../../../theme/useIsTablet';
import { safeGoBack } from '../../../lib/safeGoBack';
// Screen Guide (2026-10-31): the header ⓘ "this screen, explained" — one
// guide for the list, one for the editor.
import { ScreenGuideHintAnchor, ScreenGuideHost, ScreenGuideKey } from '../../../features/lab/screenGuide';
import { CALC_SCREEN_GUIDES } from './calcScreenGuides';

type Nav = NativeStackNavigationProp<RootStackParamList>;

/** Curated kinds for project values (spec examples: room dims, temperature,
 *  distances, cable length, impedance, sensitivity, power, target SPL…). */
const PROJECT_KINDS: { kind: QuantityKind; label: string }[] = [
  { kind: 'length', label: 'Length / distance' },
  { kind: 'temperature', label: 'Temperature' },
  { kind: 'spl', label: 'SPL' },
  { kind: 'power', label: 'Power' },
  { kind: 'impedance', label: 'Impedance' },
  { kind: 'sensitivity', label: 'Sensitivity' },
  { kind: 'frequency', label: 'Frequency' },
  { kind: 'time', label: 'Time' },
  { kind: 'voltage', label: 'Voltage' },
  { kind: 'percent', label: 'Percent' },
  { kind: 'number', label: 'Count' },
];

/** Editor row state — raw text in the selected display unit. */
type DraftValue = { label: string; kindIdx: number; unitIdx: number; raw: string };

/** A value's units: the PLAIN units of its kind (`unitsFor`), never an alias.
 *  A saved value keeps no weighting, so an SPL offered a dBA chip was saved as
 *  85 dBA and reopened as 85 dB SPL (calc audit R2 K11, owner GO 2026-11-27). */
function toDraft(p: Project): DraftValue[] {
  return p.values.map((v) => {
    const kindIdx = Math.max(0, PROJECT_KINDS.findIndex((k) => k.kind === v.quantity));
    const units = unitsFor(PROJECT_KINDS[kindIdx].kind);
    return { label: v.label, kindIdx, unitIdx: 0, raw: fmtCarried(units[0].fromBase(v.baseValue), PROJECT_KINDS[kindIdx].kind) };
  });
}

export function CalcProjectsScreen() {
  const insets = useSafeAreaInsets();
  // Tablet (owner iPad report 2026-10-06): saved projects in two columns
  // across the iPad. Phone: one column in the card column, exactly as before.
  const wide = useWideOnTablet();
  const navigation = useNavigation<Nav>();
  const { entitlement, resolved, tierKnown, tierReadFailed } = useEntitlement();
  // workflowLimitsFor, not WORKFLOW_LIMITS[entitlement] — hold the academy row
  // until the entitlement read lands (roll-out 2026-09-11); see the helper.
  const limits = workflowLimitsFor(entitlement, resolved);
  /** A signed-in learner whose read failed reads 'guest' (see tier.ts). */
  const tierUnconfirmed = useTier() === 'guest' && !tierKnown;

  const [projects, setProjects] = useState<Project[]>([]);
  // Inline editor: null = list view; {id: null} = creating new.
  const [editing, setEditing] = useState<{ id: string | null; createdAt: string | null } | null>(null);
  const [name, setName] = useState('');
  const [notes, setNotes] = useState('');
  const [values, setValues] = useState<DraftValue[]>([]);
  // Unsaved-changes tracking (bug hunt 2026-09-29): the editor as it was
  // opened, so BACK can ask before throwing typed values away. Android BACK
  // used to leave the whole screen mid-edit with no question at all.
  const openedAsRef = useRef('');
  const draftKey = (n: string, no: string, vs: DraftValue[]) => JSON.stringify([n, no, vs]);
  const dirty = editing != null && draftKey(name, notes, values) !== openedAsRef.current;
  // One save at a time — a double SAVE on a NEW project wrote it twice under
  // two ids (bug hunt 2026-09-29).
  const savingRef = useRef(false);
  // The account this editor's values belong to (night bug pass 3, 2026-10-01):
  // a SAVE that lands after a sign-out wipe is dropped by the store, never
  // written into the next session's projects.
  const storeGenRef = useRef(workflowGeneration());

  const closeEditor = useCallback(() => {
    if (!dirty) {
      setEditing(null);
      return;
    }
    confirmDialog('Discard changes?', 'This project has unsaved changes.', 'Discard', () => setEditing(null), {
      cancelText: 'Keep editing',
      destructive: true,
    });
  }, [dirty]);

  // Hardware BACK / iOS swipe while the inline editor is open closes the
  // editor (asking first when dirty), exactly like the header ‹. Only back/pop
  // actions are held; a navigation reset (sign-out) always goes through.
  useEffect(() => {
    const unsub = navigation.addListener('beforeRemove', (e) => {
      if (editing == null) return;
      const t = e.data.action.type;
      if (t !== 'GO_BACK' && t !== 'POP') return;
      e.preventDefault();
      closeEditor();
    });
    return unsub;
  }, [navigation, editing, closeEditor]);

  // Only the NEWEST list may land (pattern hunt P2, 2026-10-02): the mount
  // load and a save's reload overlap; the older list landing last hid the
  // project just saved.
  const reloadSeq = useRef(0);
  // The LOADING face (hunt 10, 2026-10-03 — the three list faces, as Saved
  // Results and My Workflows got in hunt 7): until the first read lands the
  // list is the initial [], which showed the "no projects yet" face over
  // every saved project for as long as the read took.
  const [loaded, setLoaded] = useState(false);
  const reload = useCallback(() => {
    const my = ++reloadSeq.current;
    void workflowStore.listProjects().then((list) => {
      if (my === reloadSeq.current) setProjects(list);
      if (my === reloadSeq.current) setLoaded(true);
    });
  }, []);
  useEffect(reload, [reload]);

  const guardCreate = (count: number = projects.length): boolean => {
    if (limits.savedProjects == null || count < limits.savedProjects) return true;
    // confirmDialog / notify, not Alert.alert: RN-web's Alert is a no-op, so
    // these prompts were silent taps on the web preview (B-018/B-062).
    if (limits.savedProjects === 0 && tierUnconfirmed) {
      // Signed in, but the membership read FAILED with no remembered tier
      // (hunt 4, 2026-10-03): "Sign in" to a signed-in learner was untrue.
      notify(
        tierReadFailed ? 'Membership not confirmed' : 'One moment',
        tierReadFailed
          ? 'Couldn’t confirm your membership on this device. Check your connection and reopen the app.'
          : 'Still checking your account. Try again in a moment.',
      );
    } else if (limits.savedProjects === 0) {
      confirmDialog('Sign in to save projects', 'Saved projects need an account.', 'Sign in', () => (navigation as any).navigate('Auth'), {
        cancelText: 'Not now',
      });
    } else {
      confirmDialog(
        'Project limit reached',
        `A free account keeps up to ${limits.savedProjects} projects. Academy membership removes the limit.`,
        'See membership',
        afterDialogCloses(() => (navigation as any).navigate('Paywall')),
        { cancelText: 'Not now' },
      );
    }
    return false;
  };

  const openNew = () => {
    if (!guardCreate()) return;
    setEditing({ id: null, createdAt: null });
    setName('');
    setNotes('');
    setValues([]);
    openedAsRef.current = draftKey('', '', []);
  };

  const openEdit = (p: Project) => {
    setEditing({ id: p.id, createdAt: p.createdAt });
    const draft = toDraft(p);
    setName(p.name);
    setNotes(p.notes ?? '');
    setValues(draft);
    openedAsRef.current = draftKey(p.name, p.notes ?? '', draft);
  };

  const removeProject = (p: Project) => {
    confirmDialog(
      'Delete project?',
      `“${p.name}” and its saved values will be removed.`,
      'Delete',
      // A failed delete says so (evening hunt 3, 2026-10-02), as Saved Results
      // and My Workflows already do — it used to close the dialog and leave the
      // project in the list with nothing said.
      () =>
        void workflowStore.deleteProject(p.id).then((ok) => {
          if (!ok) return notify('Not deleted', 'The item could not be removed from this device. Nothing was changed — try again.');
          reload();
        }),
      { destructive: true },
    );
  };

  const saveProject = async () => {
    if (savingRef.current) return;
    savingRef.current = true;
    try {
      await saveProjectOnce();
    } finally {
      savingRef.current = false;
    }
  };

  const saveProjectOnce = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      notify('Name the project', 'Give the project a name before saving.');
      return;
    }
    // Not before the tier is known (night bug pass 2, 2026-10-01): until the
    // entitlement read lands `limits` is the academy row (unlimited), so a
    // free account saved past its 3 and a guest (0) saved a project at all.
    // `resolved` always flips — the provider bounds its first attempt.
    if (editing?.id == null && !resolved) {
      notify('One moment', 'Still checking your account. Tap SAVE again in a moment.');
      return;
    }
    // The limit, re-checked against the STORED list (bug pass 2026-10-01):
    // `guardCreate` reads the on-screen list, which is still empty if ＋ NEW is
    // tapped before the first load lands — so a capped account could add one
    // past its limit.
    if (editing?.id == null && limits.savedProjects != null) {
      const stored = await workflowStore.listProjects();
      if (stored.length >= limits.savedProjects) {
        setProjects(stored);
        guardCreate(stored.length);
        return;
      }
    }
    const out: Project['values'] = [];
    // ⚠️ The skips below used to be silent — the comment said "honestly" but
    // the user was told nothing, the save reported success, and a value they
    // had typed was simply gone. In the calculator lab, where the
    // source-of-truth rule applies, silence is the wrong default. Count them.
    let skipped = 0;
    // An impossible value is REFUSED at save (rulings fix 2026-12-02, toddler
    // H2): a −10 m length or −100 W power was saved without a word, and only
    // refused later inside a calculator. Name each one; save nothing.
    const impossible: string[] = [];
    for (const v of values) {
      const label = v.label.trim();
      const kind = PROJECT_KINDS[v.kindIdx].kind;
      const units = unitsFor(kind);
      // `parseQuantity`, not `parseFloat` (2026-09-17). A saved project value is
      // WORSE than a typed one: `10,000 Ω` persisted as 10 Ω under a name the
      // user chose, and CalcWorkflowRunScreen imports that `baseValue` straight
      // into calculator fields — so a 1000× error became a named, reusable
      // record that looks deliberate. A row we cannot read is skipped, exactly
      // as an incomplete one already was.
      const typed = parseQuantity(v.raw);
      const base = typed === null ? Number.NaN : units[v.unitIdx % units.length].toBase(typed);
      if (!label || !Number.isFinite(base)) {
        // A row with something typed in it that we could not read is a loss
        // worth reporting; a wholly blank row the user never filled is not.
        if (label || v.raw.trim()) skipped += 1;
        continue;
      }
      const problem = projectValueProblem(kind, base);
      if (problem) {
        impossible.push(`${label}: ${problem}`);
        continue;
      }
      if (out.some((x) => x.label === label)) {
        skipped += 1; // labels stay unique — but say a row was left out, never silently
        continue;
      }
      out.push({ label, quantity: kind, baseValue: base });
    }
    if (impossible.length > 0) {
      notify(
        'Fix a value first',
        `${impossible.join('\n')}\n\nNothing was saved. Fix ${impossible.length === 1 ? 'that value' : 'those values'}, then tap SAVE again.`,
      );
      return;
    }
    const now = new Date().toISOString();
    const p: Project = {
      id: editing?.id ?? Crypto.randomUUID(),
      name: trimmed,
      notes: notes.trim() || undefined,
      values: out,
      createdAt: editing?.createdAt ?? now,
      updatedAt: now,
    };
    const ok = await workflowStore.saveProject(p, storeGenRef.current);
    if (!ok) {
      // Fenced by an account wipe: nothing failed, and no popup for the next person.
      if (storeGenRef.current === workflowGeneration()) notify('Save failed', 'The project could not be saved. Try again.');
      return;
    }
    if (skipped > 0) {
      notify(
        'Project saved, some rows skipped',
        `${skipped} row${skipped === 1 ? '' : 's'} had no label, no readable value or a repeated label, so ${skipped === 1 ? 'it was' : 'they were'} not saved. Everything else was saved.`,
      );
    }
    setEditing(null);
    reload();
  };

  const setVal = (i: number, patch: Partial<DraftValue>) =>
    setValues((vs) => vs.map((v, k) => (k === i ? { ...v, ...patch } : v)));

  return (
    <View style={[styles.root, { paddingTop: insets.top + 10 }]}>
      <ScreenGuideHost regions={false} resetKey={editing ? 'edit' : 'list'}>
      <ScreenGuideHintAnchor>
      <View style={styles.header}>
        <Pressable
          onPress={() => (editing ? closeEditor() : safeGoBack(navigation))}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <Text style={styles.back} maxFontSizeMultiplier={BACK_GLYPH_MAX_SCALE}>‹</Text>
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{editing ? (editing.id ? 'EDIT PROJECT' : 'NEW PROJECT') : 'SAVED PROJECTS'}</Text>
          <Text style={styles.subtitle}>Reusable values for calculator workflows</Text>
        </View>
        {editing ? (
          <Pressable style={styles.saveBtn} onPress={() => void saveProject()} accessibilityRole="button" accessibilityLabel="Save project">
            <Text style={styles.saveBtnText}>SAVE</Text>
          </Pressable>
        ) : (
          <Pressable style={styles.saveBtn} onPress={openNew} accessibilityRole="button" accessibilityLabel="New project">
            <Text style={styles.saveBtnText}>＋ NEW</Text>
          </Pressable>
        )}
        <ScreenGuideKey
          title={editing ? (editing.id ? 'EDIT PROJECT' : 'NEW PROJECT') : 'SAVED PROJECTS'}
          guide={editing ? CALC_SCREEN_GUIDES.projectEdit : CALC_SCREEN_GUIDES.projects}
        />
      </View>
      </ScreenGuideHintAnchor>

      {!editing ? (
        // A FlatList, not ScrollView + map (perf decisions 2026-10-04): the
        // saved list has no upper bound, and only the cards on screen are
        // built. The three faces — loading / unreadable / truly empty — are
        // the list's empty face, word for word as before; newest-load-wins is
        // unchanged (loadTicket above). The editor below stays a ScrollView.
        <FlatList
          data={loaded ? projects : []}
          keyExtractor={(p) => p.id}
          // numColumns cannot change on a mounted list — re-key it.
          key={wide ? 'cols-2' : 'cols-1'}
          numColumns={wide ? 2 : 1}
          columnWrapperStyle={wide ? styles.tabletRow : undefined}
          contentContainerStyle={[styles.scroll, cardColumn, wide, { paddingBottom: 40 + insets.bottom }]}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={!loaded ? (
            <Text style={styles.caption}>Loading your projects…</Text>
          ) : workflowListUnreadable(projects) ? (
            // A failed READ is not an empty list (hunt 5, 2026-10-03).
            <Text style={styles.caption}>
              Your saved projects could not be read from this device just now — they are not lost, and nothing will be written over them. Leave this screen and come back to try again.
            </Text>
          ) : (
            <Text style={styles.caption}>
              A project stores a venue or rig’s values — room dimensions, temperature, listener
              distance, impedance, target SPL — so any workflow can pull them in with one tap.
            </Text>
          )}
          renderItem={({ item: p }) => (
            <View style={[styles.card, wide && styles.tabletCell]}>
              <Text style={styles.cardName}>{p.name}</Text>
              {p.notes ? <Text style={styles.caption}>{p.notes}</Text> : null}
              <Text style={styles.valueLine}>
                {p.values.length === 0
                  ? 'no values yet'
                  : p.values.map((v) => `${v.label}`).join(' · ')}
              </Text>
              <View style={styles.actionRow}>
                <ActionBtn label="EDIT" onPress={() => openEdit(p)} />
                <ActionBtn label="DELETE" destructive onPress={() => removeProject(p)} />
              </View>
            </View>
          )}
        />
      ) : (
        <ScrollView contentContainerStyle={[styles.scroll, cardColumn, { paddingBottom: 40 + insets.bottom }]} keyboardShouldPersistTaps="handled">
          <>
            <Text style={styles.fieldLabel}>PROJECT NAME</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="e.g. Church Sanctuary"
              placeholderTextColor="#4c4d55"
              accessibilityLabel="Project name"
            />
            <Text style={styles.fieldLabel}>NOTES (OPTIONAL)</Text>
            <TextInput
              style={styles.input}
              value={notes}
              onChangeText={setNotes}
              placeholder="Anything worth remembering about this venue or rig"
              placeholderTextColor="#4c4d55"
              accessibilityLabel="Project notes"
            />

            <Text style={styles.fieldLabel}>VALUES · {values.length}</Text>
            {values.map((v, i) => {
              const kind = PROJECT_KINDS[v.kindIdx];
              const units = unitsFor(kind.kind);
              const unit = units[v.unitIdx % units.length];
              // The same refusal as SAVE, said under the row while typing.
              const typedVal = parseQuantity(v.raw);
              const rowProblem = typedVal === null ? null : projectValueProblem(kind.kind, unit.toBase(typedVal));
              return (
                <View key={i} style={styles.valueCard}>
                  <View style={styles.valueRow}>
                    <TextInput
                      style={[styles.input, { flex: 1 }]}
                      value={v.label}
                      onChangeText={(t) => setVal(i, { label: t })}
                      placeholder="Label (e.g. Listener distance)"
                      placeholderTextColor="#4c4d55"
                      accessibilityLabel={`Value ${i + 1} label`}
                    />
                    <Pressable
                      style={styles.kindChip}
                      onPress={() => setVal(i, { kindIdx: (v.kindIdx + 1) % PROJECT_KINDS.length, unitIdx: 0, raw: '' })}
                      accessibilityRole="button"
                      accessibilityLabel={`Value type ${kind.label}, tap to change`}
                    >
                      <Text style={styles.kindChipText}>{kind.label} ⇄</Text>
                    </Pressable>
                  </View>
                  <View style={styles.valueRow}>
                    <TextInput
                      style={[styles.input, { flex: 1 }]}
                      value={v.raw}
                      onChangeText={(t) => setVal(i, { raw: t })}
                      placeholder="0"
                      placeholderTextColor="#4c4d55"
                      keyboardType={calcKeyboard()}
                      autoCorrect={false}
                      accessibilityLabel={`Value ${i + 1} number`}
                    />
                    {unit.label !== '' ? (
                      <Pressable
                        style={styles.kindChip}
                        onPress={() => setVal(i, { unitIdx: (v.unitIdx + 1) % units.length })}
                        disabled={units.length < 2}
                        accessibilityRole="button"
                        accessibilityLabel={`Unit ${unit.label}${units.length > 1 ? ', tap to change' : ''}`}
                      >
                        <Text style={styles.kindChipText}>{unit.label}{units.length > 1 ? ' ⇄' : ''}</Text>
                      </Pressable>
                    ) : null}
                    <Pressable
                      style={styles.removeBtn}
                      // By the row itself, not its index (bug pass 2026-10-01):
                      // a double tap on ✕ removed this row AND the one below.
                      onPress={() => setValues((vs) => vs.filter((x) => x !== v))}
                      hitSlop={8}
                      accessibilityRole="button"
                      accessibilityLabel={`Remove value ${i + 1}`}
                    >
                      {/* Capped like the back glyph (rulings fix 2026-12-02,
                          toddler H7): a fixed 34-pt key clipped its ✕ at the
                          largest text size. */}
                      <Text style={styles.removeBtnText} maxFontSizeMultiplier={BACK_GLYPH_MAX_SCALE}>✕</Text>
                    </Pressable>
                  </View>
                  {rowProblem ? <Text style={styles.warnText}>⚠ {rowProblem}</Text> : null}
                </View>
              );
            })}
            <Pressable
              style={styles.addBtn}
              onPress={() => setValues((vs) => [...vs, { label: '', kindIdx: 0, unitIdx: 0, raw: '' }])}
              accessibilityRole="button"
              accessibilityLabel="Add value"
            >
              <Text style={styles.addBtnText}>＋ ADD VALUE</Text>
            </Pressable>
            <Text style={styles.caption}>
              Rows without a label or a valid number are skipped when you save. Workflows only offer a
              project value to inputs of the SAME kind: a power value never goes into a voltage box.
            </Text>
          </>
        </ScrollView>
      )}
      </ScreenGuideHost>
    </View>
  );
}

function ActionBtn({ label, onPress, destructive }: { label: string; onPress: () => void; destructive?: boolean }) {
  return (
    <Pressable style={[styles.actionBtn, destructive && styles.actionBtnDanger]} onPress={onPress} accessibilityRole="button" accessibilityLabel={label}>
      <Text style={[styles.actionText, destructive && styles.actionTextDanger]}>{label}</Text>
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
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  saveBtnText: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.2, color: colors.green },
  scroll: { padding: 16, paddingBottom: 40, gap: 8 },
  caption: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17, color: colors.textSub },
  fieldLabel: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 1.4, color: colors.amber, marginTop: 6 },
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
  // Tablet two-column list (owner iPad report 2026-10-06); a lone last card
  // keeps half the row.
  tabletRow: { gap: 8 },
  tabletCell: { flex: 1, maxWidth: '50%' },
  card: { borderRadius: 10, borderWidth: 1, borderColor: '#26262c', backgroundColor: '#131316', padding: 12, gap: 6 },
  cardName: { fontFamily: fonts.oswaldMedium, fontSize: 15.5, letterSpacing: 0.5, color: colors.textPrimary },
  valueLine: { fontFamily: fonts.mono, fontSize: 12, lineHeight: 17, color: colors.textSub },
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 2 },
  actionBtn: { borderRadius: 7, borderWidth: 1, borderColor: '#3a3a3a', backgroundColor: '#161616', paddingHorizontal: 10, paddingVertical: 6 },
  actionBtnDanger: { borderColor: 'rgba(255,75,58,.5)', backgroundColor: '#1c0f0d' },
  actionText: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 1, color: colors.textSecondary },
  actionTextDanger: { color: '#ff8d7a' },
  valueCard: { borderRadius: 10, borderWidth: 1, borderColor: '#26262c', backgroundColor: '#131316', padding: 10, gap: 8 },
  valueRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  kindChip: { borderRadius: 8, borderWidth: 1.5, borderColor: '#45495a', paddingHorizontal: 10, paddingVertical: 9, backgroundColor: '#2a2c36' },
  kindChipText: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 0.6, color: colors.amber },
  removeBtn: {
    width: 34,
    height: 34,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: 'rgba(255,75,58,.5)',
    backgroundColor: '#1c0f0d',
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeBtnText: { fontFamily: fonts.oswaldSemiBold, fontSize: 14, color: '#ff8d7a' },
  warnText: { fontFamily: fonts.barlowMedium, fontSize: 12.5, lineHeight: 17, color: '#ff9b8f' },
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
});
