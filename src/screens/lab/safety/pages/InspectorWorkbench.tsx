/**
 * The Safety Inspector workbench (Pro Audio Safety Lab): ONE inspection of one
 * environment (or one final-inspection variant), used by Lesson 15 (guided
 * practice) and the final assessment (unmarked). Scoring is engine/inspection.
 *
 *   THE SCENE     the plan with every object as a lettered badge and touch
 *                 spot, its KEY in the same frame (art/d_scene);
 *   OBJECTS       the same objects as a list (letter, name, the learner's own
 *                 status): the accessible equivalent of the drawing;
 *   INSPECTING    the open object: what you see; classify; who could be
 *                 harmed and how badly; controls (one or more); decision;
 *                 RECORD THIS OBJECT. Guided practice then shows the
 *                 simulated state and, for a critical miss or an unsafe
 *                 action, a STOP WORK box with the lesson link. The final
 *                 inspection shows nothing until you finish;
 *   FINISH        names any object not yet recorded first; then the
 *   DEBRIEF       result, every missed item with its debrief and lesson link,
 *                 "held — pending qualified confirmation" items, and a retry.
 *
 * Inspected is kept apart from corrected: opening an object marks it
 * inspected; only a recorded decision counts. Never "safe": the best state is
 * "simulated controls addressed", and a pass ends with the spec's line about
 * real workplaces. No timer, no sound, nothing flashes; never blocks paging.
 *
 * An inspection IN PROGRESS is kept for the visit (owner answers F3 + B6,
 * 2026-12-15): with a `keepKey`, what the student recorded, the open object
 * and a finished debrief come back after a "Taught in Lesson N ›" link or any
 * other page change (useKeptState: memory only, never a pass, gone with START
 * OVER and when the lab is left). The page drops the key to start again.
 */
import { useMemo, useRef, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../../../../theme/tokens';
import { WalkAnchor } from '../../../../features/lab/walkthrough/WalkAnchor';
import { useBringLater } from '../../kit/bringIntoView';
import { useKeptState } from './useKeptWork';
import { StopGlyph, STOP_RED, cardStyles } from '../../grounding/pages/DecisionCards';
import type { Decision, Group, InspectEnvironment, InspectObject, SafetyLessonId, Severity } from '../labTypes';
import { InspectSceneFigure } from '../art/d_scene/scene';
import {
  CLASS_WORDS,
  DECISION_ORDER,
  DECISION_WORDS,
  GROUP_ORDER,
  GROUP_WORDS,
  LEVEL_WORDS,
  MISS_WORDS,
  SEVERITY_ORDER,
  SEVERITY_WORDS,
  STATUS_WORDS,
  asSentence,
  evaluateInspection,
  evaluateObject,
  fitLine,
  feedbackShown,
  hazardCountShown,
  inspectionObjects,
  lessonFor,
  markerShown,
  objectLetter,
  objectStatus,
  otherHazardsLine,
  recordsForRetry,
  sceneFactsLine,
  simWordsFor,
  type Classification,
  type InspectMode,
  type InspectionRecords,
  type InspectionResult,
  type ObjectRecord,
} from '../engine/inspection';

/** The words and the jump for "taught in Lesson N". */
export type InspectorLessonLink = (lessonId: SafetyLessonId) => { label: string; go?: () => void } | undefined;

/** The end line for a passed inspection (spec §10), word for word. */
export const INSPECTOR_END_LINE = 'You addressed the hazards in this exercise. Real workplaces require site-specific checks and qualified approvals.';

type Anchor = `${string}.${string}`;

export function InspectorWorkbench({
  mode,
  env,
  objectIds,
  anchors,
  lessonLink,
  onResult,
  onStartAgain,
  startAgainLabel,
  keepKey,
}: {
  mode: InspectMode;
  env: InspectEnvironment;
  objectIds?: readonly string[];
  /** The name this inspection's work in progress is kept under for the visit (F3 + B6). None: not kept. */
  keepKey?: string;
  anchors: { scene: Anchor; key: Anchor; debrief?: Anchor };
  lessonLink: InspectorLessonLink;
  onResult: (r: InspectionResult) => void;
  onStartAgain: () => void;
  startAgainLabel: string;
}) {
  const objects = useMemo(() => inspectionObjects(env, objectIds), [env, objectIds]);
  // Kept for the visit (F3 + B6): the records, what is recorded, the open object and a finished result.
  const [records, setRecords] = useKeptState<Record<string, ObjectRecord>>(keepKey && `${keepKey}/records`, {});
  const [recorded, setRecorded] = useKeptState<Record<string, boolean>>(keepKey && `${keepKey}/recorded`, {});
  const [openId, setOpenId] = useKeptState<string | undefined>(keepKey && `${keepKey}/open`, undefined);
  const [result, setResult] = useKeptState<InspectionResult | null>(keepKey && `${keepKey}/result`, null);
  const [warn, setWarn] = useState(false);
  const locked = !!result;
  // The sheet opens under the list and the debrief under the sheet: each is brought into view when the
  // student's tap opens it somewhere else on the page (the plan, RETRY MISSED ITEMS, FINISH).
  const bringLater = useBringLater();
  const sheetRef = useRef<View>(null);
  const debriefRef = useRef<View>(null);

  const letterOf = (id: string) => objectLetter(objects.findIndex((o) => o.id === id));
  const statusOf = (id: string) => objectStatus(records[id], !!recorded[id]);
  const count = hazardCountShown(mode, objects);

  const open = (id: string) => {
    setOpenId(id);
    // Once the inspection is finished the result stands: opening an object
    // then is only reading, and no longer marks it inspected (S-C-010).
    if (!locked && !records[id]?.inspected) setRecords((r) => ({ ...r, [id]: { ...r[id], inspected: true } }));
    bringLater(() => sheetRef.current);
  };
  const patch = (id: string, p: Partial<ObjectRecord>) => {
    if (locked || recorded[id]) return;
    setRecords((r) => ({ ...r, [id]: { ...r[id], ...p } }));
  };
  const record = (id: string) => {
    if (locked) return;
    setRecorded((x) => ({ ...x, [id]: true }));
    setWarn(false);
  };
  const edit = (id: string) => {
    if (locked) return;
    setRecorded((x) => ({ ...x, [id]: false }));
  };

  /** Only a RECORDED object's choices count; an opened one counts as inspected. */
  const scored = (): InspectionRecords =>
    Object.fromEntries(objects.map((o) => [o.id, recorded[o.id] ? records[o.id] : records[o.id]?.inspected ? { inspected: true } : undefined]));

  const notRecorded = objects.filter((o) => !recorded[o.id]);

  const finish = (force: boolean) => {
    if (locked) return;
    if (notRecorded.length && !force) {
      setWarn(true);
      return;
    }
    const r = evaluateInspection(env, scored(), objectIds);
    setResult(r);
    setWarn(false);
    setOpenId(undefined);
    onResult(r);
    bringLater(() => debriefRef.current, 'always');
  };

  const retryMissed = () => {
    if (!result) return;
    const missed = new Set(result.missed);
    // The first missed object opens by itself below, so it stays INSPECTED: only `open()` sets that mark, and
    // without it a correct retry on that object still scored "Not inspected." (pass-1 redo, S-CODE-001).
    setRecords((r) => recordsForRetry(r, result.missed));
    setRecorded((r) => Object.fromEntries(Object.entries(r).filter(([id]) => !missed.has(id))));
    setResult(null);
    setOpenId(result.missed[0]);
    bringLater(() => sheetRef.current, 'always');
  };

  const openObj = objects.find((o) => o.id === openId);

  return (
    <View style={styles.wrap}>
      <View style={[styles.modeBox, mode === 'guided' ? styles.modeGuided : styles.modeFinal]}>
        <Text style={styles.modeHead}>{mode === 'guided' ? 'GUIDED PRACTICE' : 'FINAL INSPECTION · UNMARKED'}</Text>
        <Text style={styles.modeText}>
          {count !== null
            ? `This site has ${count} hazards, each marked with an ! in a diamond on the plan and with “marked hazard” in the list. The other objects are normal items. Inspect every object.`
            : 'Nothing is marked and there is no count of hazards. Inspect every object, decide what each one needs, then finish the inspection.'}
        </Text>
      </View>

      <InspectSceneFigure env={env} objects={objects} mode={mode} statusOf={statusOf} openId={openId} onOpen={open} figureAnchor={anchors.scene} keyAnchor={anchors.key} />

      <View style={styles.list}>
        <Text style={cardStyles.groupHead}>OBJECTS · OPEN ONE TO INSPECT IT</Text>
        {objects.map((o, i) => {
          const st = statusOf(o.id);
          const isOpen = o.id === openId;
          const marked = markerShown(mode, o);
          const sim = feedbackShown(mode) && recorded[o.id] ? simWordsFor(evaluateObject(o, records[o.id])) : undefined;
          const line = `${STATUS_WORDS[st]}${marked ? ' · marked hazard' : ''}${sim ? ` · ${sim}` : ''}`;
          return (
            <Pressable
              key={o.id}
              onPress={() => open(o.id)}
              accessibilityRole="button"
              accessibilityState={{ selected: isOpen }}
              accessibilityLabel={`${objectLetter(i)}, ${o.label}. ${line}.${isOpen ? ' Open.' : ''}`}
              style={({ pressed }) => [cardStyles.entry, isOpen && cardStyles.entryOpen, pressed && cardStyles.choicePressed]}
            >
              <Text style={styles.letter}>{objectLetter(i)}</Text>
              <View style={styles.entryBody}>
                <Text style={[cardStyles.entryText, isOpen && { color: colors.textPrimary }]}>{o.label}</Text>
                <Text style={styles.entryStatus}>{line}</Text>
              </View>
              {marked ? <Text style={styles.markGlyph}>!</Text> : null}
            </Pressable>
          );
        })}
      </View>

      {openObj ? (
        <View ref={sheetRef} collapsable={false}>
        <InspectorSheet
          key={openObj.id}
          mode={mode}
          env={env}
          obj={openObj}
          letter={letterOf(openObj.id)}
          rec={records[openObj.id]}
          isRecorded={!!recorded[openObj.id]}
          locked={locked}
          onPatch={(p) => patch(openObj.id, p)}
          onRecord={() => record(openObj.id)}
          onEdit={() => edit(openObj.id)}
          lessonLink={lessonLink}
        />
        </View>
      ) : !locked ? (
        <View style={cardStyles.empty}>
          <Text style={cardStyles.emptyText}>Open an object on the plan or in the list to inspect it.</Text>
        </View>
      ) : null}

      {!locked ? (
        <View style={styles.finish}>
          {warn && notRecorded.length ? (
            <View style={styles.warn} accessibilityLiveRegion="polite">
              <Text style={styles.warnText}>{`Not recorded yet: ${notRecorded.map((o) => `${letterOf(o.id)} ${o.label}`).join('; ')}. A normal item you leave alone stays in normal use; anything else counts as not addressed.`}</Text>
              <View style={styles.row}>
                <Btn label="KEEP INSPECTING" onPress={() => setWarn(false)} alt />
                <Btn label="FINISH ANYWAY" onPress={() => finish(true)} />
              </View>
            </View>
          ) : (
            <Btn label={mode === 'guided' ? 'FINISH AND SEE THE DEBRIEF' : 'FINISH THE INSPECTION'} onPress={() => finish(false)} />
          )}
        </View>
      ) : null}

      <View ref={debriefRef} collapsable={false}>
      <Anchored id={anchors.debrief}>
        {result ? (
          <InspectorDebrief mode={mode} env={env} objects={objects} result={result} records={scored()} letterOf={letterOf} lessonLink={lessonLink} onRetryMissed={mode === 'guided' ? retryMissed : undefined} onStartAgain={onStartAgain} startAgainLabel={startAgainLabel} />
        ) : (
          <View style={cardStyles.empty}>
            <Text style={cardStyles.emptyText}>The debrief appears here when you finish the inspection: what was addressed, anything missed and why, and a retry.</Text>
          </View>
        )}
      </Anchored>
      </View>
    </View>
  );
}

/** The brief (spec workflow step 2): role, task, site rules and resources. */
export function InspectorBrief({ env }: { env: InspectEnvironment }) {
  const b = env.brief;
  return (
    <View style={[cardStyles.details, styles.brief]}>
      <Text style={cardStyles.detailsHead}>{`THE BRIEF · ${env.title.toUpperCase()}`}</Text>
      <Text style={cardStyles.detailLine}>
        <Text style={styles.briefLabel}>Your role: </Text>
        {b.role}
      </Text>
      <Text style={cardStyles.detailLine}>
        <Text style={styles.briefLabel}>The task: </Text>
        {b.task}
      </Text>
      <Text style={styles.briefLabel}>Site rules</Text>
      {b.rules.map((r, i) => (
        <View key={i} style={cardStyles.point}>
          <Text style={cardStyles.bullet}>•</Text>
          <Text style={[cardStyles.detailLine, cardStyles.pointText]}>{r}</Text>
        </View>
      ))}
      <Text style={styles.briefLabel}>Resources you have</Text>
      {b.resources.map((r, i) => (
        <View key={i} style={cardStyles.point}>
          <Text style={cardStyles.bullet}>•</Text>
          <Text style={[cardStyles.detailLine, cardStyles.pointText]}>{r}</Text>
        </View>
      ))}
    </View>
  );
}

function Anchored({ id, children }: { id?: Anchor; children: ReactNode }) {
  return id ? <WalkAnchor id={id}>{children}</WalkAnchor> : <View>{children}</View>;
}

function Btn({ label, onPress, alt = false, disabled = false }: { label: string; onPress: () => void; alt?: boolean; disabled?: boolean }) {
  return (
    <Pressable
      onPress={disabled ? undefined : onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      accessibilityLabel={label.charAt(0) + label.slice(1).toLowerCase()}
      style={({ pressed }) => [styles.btn, alt && styles.btnAlt, disabled && styles.btnOff, pressed && !disabled && cardStyles.choicePressed]}
    >
      <Text style={[styles.btnText, alt && { color: colors.amber }]}>{label}</Text>
    </Pressable>
  );
}

/* ── one object's inspection sheet ───────────────────────────────────────── */

function Option({ label, sub, checked, onPress, role, disabled }: { label: string; sub?: string; checked: boolean; onPress: () => void; role: 'radio' | 'checkbox'; disabled: boolean }) {
  return (
    <Pressable
      onPress={disabled ? undefined : onPress}
      disabled={disabled}
      accessibilityRole={role}
      accessibilityState={{ checked, disabled }}
      accessibilityLabel={sub ? `${label.replace(/\.$/, '')}. ${sub}` : label}
      style={({ pressed }) => [cardStyles.choice, checked && styles.optOn, disabled && !checked && styles.optOff, pressed && !disabled && cardStyles.choicePressed]}
    >
      <Text style={[cardStyles.choiceMark, checked && { color: colors.cyanBright }]}>{role === 'radio' ? (checked ? '●' : '○') : checked ? '☑' : '☐'}</Text>
      <View style={styles.entryBody}>
        <Text style={cardStyles.choiceText}>{label}</Text>
        {sub ? <Text style={styles.optSub}>{sub}</Text> : null}
      </View>
    </Pressable>
  );
}

function Step({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.step}>
      <Text style={styles.stepHead}>{title}</Text>
      {children}
    </View>
  );
}

function InspectorSheet({
  mode,
  env,
  obj,
  letter,
  rec,
  isRecorded,
  locked,
  onPatch,
  onRecord,
  onEdit,
  lessonLink,
}: {
  mode: InspectMode;
  env: InspectEnvironment;
  obj: InspectObject;
  letter: string;
  rec: ObjectRecord | undefined;
  isRecorded: boolean;
  locked: boolean;
  onPatch: (p: Partial<ObjectRecord>) => void;
  onRecord: () => void;
  onEdit: () => void;
  lessonLink: InspectorLessonLink;
}) {
  const frozen = locked || isRecorded;
  const chosen = new Set(rec?.controls ?? []);
  const exposed = new Set(rec?.exposed ?? []);
  const toggleControl = (id: string) => onPatch({ controls: chosen.has(id) ? [...chosen].filter((x) => x !== id) : [...chosen, id] });
  const toggleGroup = (g: Group) => onPatch({ exposed: exposed.has(g) ? [...exposed].filter((x) => x !== g) : [...exposed, g] });
  const ready = !!rec?.classification && !!rec?.decision;
  const out = isRecorded ? evaluateObject(obj, rec) : undefined;
  const guided = feedbackShown(mode);
  const link = lessonFor(env.id, obj.id);
  const ll = link ? lessonLink(link) : undefined;
  const unsafePicked = obj.controls.filter((c) => c.unsafe && chosen.has(c.id));
  // Guided feedback only (this block is never drawn in the final inspection): who, how badly, the fitting decision.
  const facts = sceneFactsLine(obj);

  return (
    <View style={[cardStyles.card, styles.sheet]}>
      <Text style={styles.sheetHead}>{`INSPECTING · ${letter}`}</Text>
      <Text style={cardStyles.cardTitle}>{obj.label}</Text>
      <View style={cardStyles.details}>
        <Text style={cardStyles.detailsHead}>WHAT YOU SEE</Text>
        <Text style={cardStyles.detailLine}>{obj.observe}</Text>
      </View>

      <Step title="CLASSIFY">
        <View style={cardStyles.choices} accessibilityRole="radiogroup">
          {(['hazard', 'no_hazard'] as Classification[]).map((c) => (
            <Option key={c} role="radio" label={CLASS_WORDS[c]} checked={rec?.classification === c} disabled={frozen} onPress={() => onPatch({ classification: c })} />
          ))}
        </View>
      </Step>

      {rec?.classification === 'hazard' ? (
        <>
          <Step title="WHO COULD BE HARMED · CHOOSE ANY">
            <View style={cardStyles.choices}>
              {GROUP_ORDER.map((g) => (
                <Option key={g} role="checkbox" label={GROUP_WORDS[g]} checked={exposed.has(g)} disabled={frozen} onPress={() => toggleGroup(g)} />
              ))}
            </View>
          </Step>
          <Step title="HOW BADLY">
            <View style={cardStyles.choices} accessibilityRole="radiogroup">
              {SEVERITY_ORDER.map((s) => (
                <Option key={s} role="radio" label={SEVERITY_WORDS[s]} checked={rec?.severity === s} disabled={frozen} onPress={() => onPatch({ severity: s as Severity })} />
              ))}
            </View>
          </Step>
        </>
      ) : null}

      <Step title="CONTROLS · CHOOSE ONE OR MORE">
        <View style={cardStyles.choices}>
          {obj.controls.map((c) => (
            <Option key={c.id} role="checkbox" label={c.text} sub={LEVEL_WORDS[c.level]} checked={chosen.has(c.id)} disabled={frozen} onPress={() => toggleControl(c.id)} />
          ))}
        </View>
      </Step>

      <Step title="DECISION">
        <View style={cardStyles.choices} accessibilityRole="radiogroup">
          {DECISION_ORDER.map((d) => (
            <Option key={d} role="radio" label={DECISION_WORDS[d]} checked={rec?.decision === d} disabled={frozen} onPress={() => onPatch({ decision: d as Decision })} />
          ))}
        </View>
      </Step>

      {!isRecorded ? (
        locked ? null : (
          <View style={styles.recordWrap}>
            {!ready ? <Text style={styles.hint}>Choose a classification and a decision to record this object.</Text> : null}
            <Btn label="RECORD THIS OBJECT" onPress={onRecord} disabled={!ready} />
          </View>
        )
      ) : guided && out ? (
        <View style={styles.feedback} accessibilityLiveRegion="polite">
          <View style={[styles.simBox, out.state === 'addressed' || out.state === 'normal' ? styles.simOk : out.state === 'pending' ? styles.simPending : styles.simNot]}>
            <Text style={styles.simHead}>SIMULATED STATE</Text>
            <Text style={styles.simText}>{simWordsFor(out)}</Text>
            {out.state === 'pending' ? <Text style={styles.simNote}>Controlled for now, not repaired. Work there waits until the qualified person confirms it.</Text> : null}
          </View>
          {out.fails ? (
            <View style={cardStyles.stopBox}>
              <View style={cardStyles.stopHeadRow}>
                <StopGlyph size={16} />
                <Text style={cardStyles.stopHead}>STOP WORK</Text>
              </View>
              {unsafePicked.length ? unsafePicked.map((c) => <Text key={c.id} style={cardStyles.stopText}>{c.why}</Text>) : <Text style={cardStyles.stopText}>{out.reason ? MISS_WORDS[out.reason] : ''}</Text>}
              <Text style={cardStyles.stopText}>{obj.debrief}</Text>
              <LessonLinkView link={ll} />
            </View>
          ) : !out.ok && out.reason ? (
            <Text style={[cardStyles.why, cardStyles.whyWrong, { paddingLeft: 0 }]}>{`${MISS_WORDS[out.reason]} ${obj.debrief}`}</Text>
          ) : null}
          {[...chosen].length ? (
            <View style={styles.whys}>
              <Text style={cardStyles.detailsHead}>YOUR CONTROLS</Text>
              {obj.controls
                .filter((c) => chosen.has(c.id))
                .map((c) => (
                  <Text key={c.id} style={[styles.whyLine, c.valid ? { color: '#bdf5cb' } : c.unsafe ? { color: '#ffb3a8' } : { color: '#ffd0a6' }]}>{`${c.valid ? '✓' : '✕'} ${asSentence(c.text)} ${c.why}`}</Text>
                ))}
            </View>
          ) : null}
          {facts ? <Text style={styles.whyLine}>{facts}</Text> : null}
          {!locked ? <Btn label="CHANGE MY ANSWERS" onPress={onEdit} alt /> : null}
        </View>
      ) : (
        <View style={styles.feedback}>
          <Text style={styles.hint}>{locked ? 'Recorded.' : 'Recorded. You can change it until you finish the inspection.'}</Text>
          {!locked ? <Btn label="CHANGE MY ANSWERS" onPress={onEdit} alt /> : null}
        </View>
      )}
    </View>
  );
}

function LessonLinkView({ link }: { link: { label: string; go?: () => void } | undefined }) {
  if (!link) return null;
  return link.go ? (
    <Pressable onPress={link.go} accessibilityRole="link" accessibilityLabel={link.label} style={({ pressed }) => [styles.link, pressed && cardStyles.choicePressed]}>
      <Text style={styles.linkText}>{`${link.label} ›`}</Text>
    </Pressable>
  ) : (
    <Text style={styles.linkPlain}>{link.label}</Text>
  );
}

/* ── the debrief ─────────────────────────────────────────────────────────── */

function InspectorDebrief({
  mode,
  env,
  objects,
  result,
  records,
  letterOf,
  lessonLink,
  onRetryMissed,
  onStartAgain,
  startAgainLabel,
}: {
  mode: InspectMode;
  env: InspectEnvironment;
  objects: readonly InspectObject[];
  result: InspectionResult;
  /** The records that were SCORED (a control ticked on an object that was never recorded is not quoted back). */
  records: InspectionRecords;
  letterOf: (id: string) => string;
  lessonLink: InspectorLessonLink;
  onRetryMissed?: () => void;
  onStartAgain: () => void;
  startAgainLabel: string;
}) {
  const byId = (id: string) => objects.find((o) => o.id === id)!;
  const passed = result.passed;
  const name = (id: string) => `${letterOf(id)} ${byId(id).label}`;
  return (
    <View style={styles.debrief} accessibilityLiveRegion="polite">
      <Text style={cardStyles.sectionHead}>DEBRIEF</Text>
      <View style={[styles.verdict, passed ? styles.verdictPass : styles.verdictNot]}>
        <Text style={[styles.verdictHead, { color: passed ? colors.green : colors.orange }]}>{passed ? (mode === 'guided' ? 'PRACTICE INSPECTION PASSED' : 'FINAL INSPECTION PASSED') : 'NOT PASSED YET'}</Text>
        <Text style={[styles.verdictLine, result.missedCritical.length ? { color: '#ffb3a8' } : null]}>
          {result.missedCritical.length ? `Critical hazards not addressed: ${result.missedCritical.map(name).join('; ')}. A pass needs every one addressed.` : 'Critical hazards: every one found and addressed.'}
        </Text>
        {result.nonCritical.total > 0 ? <Text style={styles.verdictLine}>{otherHazardsLine(result.nonCritical)}</Text> : null}
        {result.unsafeOnNormal.length ? <Text style={[styles.verdictLine, { color: '#ffb3a8' }]}>{`Unsafe action on a normal item: ${result.unsafeOnNormal.map(name).join('; ')}. That alone means you must retry the inspection.`}</Text> : null}
        {result.pending.length ? <Text style={styles.verdictLine}>{`Held, pending qualified confirmation: ${result.pending.map(name).join('; ')}. Work there waits for the qualified person.`}</Text> : null}
        {passed ? <Text style={styles.endLine}>{INSPECTOR_END_LINE}</Text> : null}
      </View>

      {result.missed.length ? (
        <View style={styles.review}>
          <Text style={cardStyles.sectionHead}>TO REVIEW</Text>
          {result.missed.map((id) => {
            const o = byId(id);
            const out = result.outcomes.find((x) => x.id === id)!;
            const chosen = new Set(records[id]?.controls ?? []);
            const unsafe = o.controls.filter((c) => c.unsafe && chosen.has(c.id));
            const better = o.controls.filter((c) => c.valid);
            const lesson = lessonFor(env.id, id);
            return (
              <View key={id} style={[styles.reviewItem, out.fails && styles.reviewStop]}>
                <View style={cardStyles.stopHeadRow}>
                  {out.fails ? <StopGlyph size={16} /> : null}
                  <Text style={[styles.reviewHead, out.fails && { color: STOP_RED }]}>{`${name(id)}${out.fails ? ' · STOP WORK' : ''}`}</Text>
                </View>
                {out.reason ? <Text style={styles.reviewLine}>{MISS_WORDS[out.reason]}</Text> : null}
                {unsafe.map((c) => (
                  <Text key={c.id} style={[styles.reviewLine, { color: '#ffd9d3' }]}>{`“${asSentence(c.text)}” ${c.why}`}</Text>
                ))}
                <Text style={styles.reviewLine}>
                  <Text style={styles.reviewLabel}>Debrief: </Text>
                  {o.debrief}
                </Text>
                {better.length ? (
                  <View style={styles.fits}>
                    <Text style={styles.reviewLabel}>{o.hazard ? 'Controls that fit:' : 'What fits:'}</Text>
                    {better.map((c) => (
                      <View key={c.id} style={cardStyles.point}>
                        <Text style={cardStyles.bullet}>•</Text>
                        <Text style={[styles.reviewLine, cardStyles.pointText]}>{fitLine(c)}</Text>
                      </View>
                    ))}
                  </View>
                ) : null}
                <LessonLinkView link={lesson ? lessonLink(lesson) : undefined} />
              </View>
            );
          })}
        </View>
      ) : null}

      <View style={styles.row}>
        {onRetryMissed && result.missed.length ? <Btn label="RETRY MISSED ITEMS" onPress={onRetryMissed} /> : null}
        <Btn label={startAgainLabel} onPress={onStartAgain} alt />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  brief: { gap: 7 },
  briefLabel: { color: '#9fd0ff', fontFamily: fonts.barlowSemiBold, fontSize: 14.5, lineHeight: 20 },
  modeBox: { borderRadius: 10, borderWidth: 1, padding: 10, gap: 4 },
  modeGuided: { borderColor: 'rgba(255,198,77,0.55)', backgroundColor: 'rgba(255,198,77,0.06)' },
  modeFinal: { borderColor: 'rgba(111,168,255,0.55)', backgroundColor: 'rgba(111,168,255,0.06)' },
  modeHead: { color: colors.amber, fontFamily: fonts.oswaldMedium, fontSize: 11.5, letterSpacing: 1.3 },
  modeText: { color: colors.textPrimary, fontFamily: fonts.barlowMedium, fontSize: 14, lineHeight: 20 },
  list: { gap: 7 },
  letter: { width: 24, textAlign: 'center', color: colors.cyanBright, fontFamily: fonts.oswaldSemiBold, fontSize: 15 },
  entryBody: { flex: 1, gap: 2 },
  entryStatus: { color: colors.textMuted, fontFamily: fonts.barlowMedium, fontSize: 12.5, lineHeight: 17 },
  markGlyph: { color: '#1b1c20', backgroundColor: '#ffc64d', fontFamily: fonts.oswaldSemiBold, fontSize: 12, width: 18, textAlign: 'center', borderRadius: 3, overflow: 'hidden' },
  sheet: { borderColor: colors.amber },
  sheetHead: { color: colors.amber, fontFamily: fonts.oswaldMedium, fontSize: 11.5, letterSpacing: 1.4 },
  step: { gap: 7 },
  stepHead: { color: '#9fd0ff', fontFamily: fonts.oswaldMedium, fontSize: 11, letterSpacing: 1.3 },
  optOn: { borderColor: colors.cyanBright, backgroundColor: 'rgba(127,212,255,0.08)' },
  optOff: { opacity: 0.55 },
  optSub: { color: colors.textMuted, fontFamily: fonts.barlowMedium, fontSize: 12, lineHeight: 16 },
  recordWrap: { gap: 6 },
  hint: { color: colors.textSub, fontFamily: fonts.barlowMedium, fontSize: 13.5, lineHeight: 19 },
  feedback: { gap: 8 },
  simBox: { borderRadius: 8, borderWidth: 1.5, padding: 10, gap: 3 },
  simOk: { borderColor: 'rgba(55,224,95,0.65)', backgroundColor: '#0f2416' },
  simPending: { borderColor: 'rgba(255,198,77,0.7)', backgroundColor: 'rgba(255,198,77,0.07)' },
  simNot: { borderColor: 'rgba(255,138,30,0.7)', backgroundColor: 'rgba(255,138,30,0.07)' },
  simHead: { color: colors.textMuted, fontFamily: fonts.oswaldMedium, fontSize: 10.5, letterSpacing: 1.3 },
  simText: { color: colors.textPrimary, fontFamily: fonts.oswaldSemiBold, fontSize: 15, letterSpacing: 0.4 },
  simNote: { color: colors.textSecondary, fontFamily: fonts.barlowMedium, fontSize: 13.5, lineHeight: 19 },
  whys: { gap: 5 },
  whyLine: { color: colors.textSecondary, fontFamily: fonts.barlowRegular, fontSize: 13.5, lineHeight: 19 },
  finish: { gap: 8 },
  warn: { borderRadius: 10, borderWidth: 1, borderColor: colors.orange, borderStyle: 'dashed', padding: 10, gap: 8 },
  warnText: { color: colors.textPrimary, fontFamily: fonts.barlowMedium, fontSize: 14, lineHeight: 20 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  btn: { minHeight: 48, flexGrow: 1, borderRadius: 10, backgroundColor: colors.amber, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14 },
  btnAlt: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: colors.amber },
  btnOff: { opacity: 0.45 },
  btnText: { color: '#1b1c20', fontFamily: fonts.oswaldSemiBold, fontSize: 14.5, letterSpacing: 1.1 },
  link: { minHeight: 44, justifyContent: 'center', borderRadius: 8, borderWidth: 1, borderColor: colors.cyanBright, paddingHorizontal: 10, paddingVertical: 8, backgroundColor: 'rgba(127,212,255,0.06)' },
  linkText: { color: colors.cyanBright, fontFamily: fonts.barlowSemiBold, fontSize: 14, lineHeight: 19 },
  linkPlain: { color: colors.textSub, fontFamily: fonts.barlowSemiBold, fontSize: 14, lineHeight: 19 },
  debrief: { gap: 12 },
  verdict: { borderRadius: 10, borderWidth: 1.5, padding: 12, gap: 5 },
  verdictPass: { borderColor: 'rgba(55,224,95,0.65)', backgroundColor: '#0f2416' },
  verdictNot: { borderColor: 'rgba(255,138,30,0.7)', backgroundColor: 'rgba(255,138,30,0.07)' },
  verdictHead: { fontFamily: fonts.oswaldSemiBold, fontSize: 17, letterSpacing: 1.2 },
  verdictLine: { color: colors.textPrimary, fontFamily: fonts.barlowMedium, fontSize: 14.5, lineHeight: 20 },
  endLine: { color: colors.textPrimary, fontFamily: fonts.barlowSemiBold, fontSize: 15, lineHeight: 21, marginTop: 4 },
  review: { gap: 10 },
  reviewItem: { borderRadius: 10, borderWidth: 1, borderColor: 'rgba(255,138,30,0.55)', backgroundColor: '#100d0a', padding: 11, gap: 6 },
  reviewStop: { borderColor: 'rgba(255,107,94,0.8)', borderWidth: 1.5, backgroundColor: '#160c0b' },
  reviewHead: { color: colors.textMuted, fontFamily: fonts.oswaldMedium, fontSize: 12.5, letterSpacing: 1.1, flexShrink: 1 },
  reviewLine: { color: colors.textSecondary, fontFamily: fonts.barlowRegular, fontSize: 14, lineHeight: 20 },
  reviewLabel: { color: colors.textSub, fontFamily: fonts.barlowSemiBold, fontSize: 14, lineHeight: 20 },
  fits: { gap: 3 },
});
