/**
 * GuidedTask — the OPTIONAL walk-through of the Stage Plot lab (handoff §9):
 * place the performers, add what each one plays or sings, assign monitors, answer the
 * review, make the packet.
 *
 * It never blocks anything, and a user working on a real gig can ignore it
 * (its own line says so). Each step is judged from the project itself
 * (spGuidedSteps), never from a button press, and is shown as done or still
 * to do in words and with a mark; there is no "N of total".
 *
 * OPEN ON A PLOT STARTED FROM A BLANK STAGE (owner 2026-11-14, approving the
 * beginner audit's quick win 13: "open the GUIDED TASK by default on a blank
 * stage and drop '(OPTIONAL)'"). That plot is the one the task completes
 * the lab on, and the five steps were the newcomer's best path, closed and
 * marked optional. On a plot started from an example band the steps stay
 * closed until asked for (the task earns nothing there). HIDE THE STEPS is
 * the user's own choice and is kept while the app is open.
 */
import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SP_GUIDED_TITLE, spGuidedOpenByDefault, spGuidedSteps, type SpGuidedStep } from '../../../features/stageplot/spReview';
import { colors, fonts } from '../../../theme/tokens';
import { useSpEditor, type SpAreaId } from './spContext';
import { Button, Section } from './spForm';

const WHERE: Record<SpGuidedStep['id'], { area: SpAreaId; go: string; how: string }> = {
  performers: { area: 'stage', go: 'Stage', how: 'Add each performer in Setup, then put them on the stage in Stage.' },
  sources: { area: 'inputs', go: 'Inputs', how: 'In Inputs, add what each performer plays or sings. For someone who plays nothing that reaches the sound system, add a source with no sound system connection.' },
  monitors: { area: 'monitors', go: 'Monitors', how: 'In Monitors, put each performer on a mix, or say they need none.' },
  review: { area: 'export', go: 'Export', how: 'The tab bar marks each area that has a question. Export lists them all.' },
  export: { area: 'export', go: 'Export', how: 'In Export, download, print or share the full or compact packet. A plot-only page does not complete this step, and neither does choosing Ready to advance or copying the summary.' },
};

/** What the task earns, said plainly (owner 2026-11-13): only a plot started
 *  from a blank stage completes this lab; an example band is for practice. */
export const SP_GUIDED_EARNS_BLANK = 'To complete this lab, finish all five steps on a plot started from a blank stage.';
export const SP_GUIDED_EARNS_EXAMPLE = 'This plot started from an example band, so it is for practice. To complete this lab, finish the five steps on a plot started from a blank stage.';
/** A plot saved before the lab recorded where a plot starts. */
export const SP_GUIDED_EARNS_UNKNOWN = 'This plot is for practice. To complete this lab, finish the five steps on a plot started from a blank stage.';
export const spGuidedEarns = (p: { startedBlank: boolean; startedFrom: string }): string => (p.startedBlank ? SP_GUIDED_EARNS_BLANK : p.startedFrom ? SP_GUIDED_EARNS_EXAMPLE : SP_GUIDED_EARNS_UNKNOWN);

/** The user's own SHOW / HIDE, remembered while the app is open: a visit to
 *  another area (often through a step's GO) does not undo it (S3-07). null
 *  until they press the button: the default above then decides. */
let stepsChoice: boolean | null = null;

export function GuidedTask() {
  const ed = useSpEditor();
  const [open, setOpenState] = useState(stepsChoice ?? spGuidedOpenByDefault(ed.project));
  const setOpen = (next: (o: boolean) => boolean) =>
    setOpenState((o) => {
      stepsChoice = next(o);
      return stepsChoice;
    });
  // Worked out only while the steps are on screen.
  const steps = useMemo(() => (open ? spGuidedSteps(ed.project, ed.exported) : []), [open, ed.project, ed.exported]);
  return (
    <Section title={SP_GUIDED_TITLE} hint={`Five steps from an empty stage to a packet. ${spGuidedEarns(ed.project)} Working on a real gig? Skip this and build what you need.`}>
      <Button label={open ? 'HIDE THE STEPS' : 'SHOW THE STEPS'} onPress={() => setOpen((o) => !o)} a11yLabel={open ? 'Hide the guided task steps' : 'Show the guided task steps'} />
      {open
        ? steps.map((s) => {
            const w = WHERE[s.id];
            return (
              <View key={s.id} style={styles.step}>
                <Text style={[styles.mark, s.done && styles.markDone]}>{s.done ? '✓' : '○'}</Text>
                <View style={styles.text}>
                  <Text style={styles.label}>{s.label}</Text>
                  {/* "Done" for the review is about its QUESTIONS: a detail that is
                      still to be confirmed is not one, and the user sees those
                      lines in Export beside this "Done". */}
                  <Text style={styles.how}>{!s.done ? `To do. ${w.how}` : s.id === 'review' ? 'Done. A detail that is still to be confirmed can stay open: it is printed as a question for the venue.' : 'Done.'}</Text>
                </View>
                <Button label="GO" onPress={() => ed.goTo(w.area)} a11yLabel={`${s.label}: ${s.done ? 'done' : 'to do'}. Go to ${w.go}`} />
              </View>
            );
          })
        : null}
    </Section>
  );
}

const styles = StyleSheet.create({
  step: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  mark: { width: 18, textAlign: 'center', fontFamily: fonts.oswaldSemiBold, fontSize: 16, color: colors.textSub },
  markDone: { color: colors.green },
  text: { flex: 1, gap: 2 },
  label: { fontFamily: fonts.barlowSemiBold, fontSize: 14.5, lineHeight: 20, color: colors.textPrimary },
  how: { fontFamily: fonts.barlowRegular, fontSize: 13, lineHeight: 18.5, color: colors.textSub },
});
