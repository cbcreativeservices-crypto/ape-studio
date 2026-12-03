/**
 * Audio Career Finder — results (owner brief 2026-09-03; design + learning
 * reviews 2026-09-04).
 *
 * The payoff comes first: the two families that lean most on what the user
 * said they would enjoy, then the profile that explains them, then three more
 * directions, one they may not have considered, and — because a result page
 * that ends in a list is a test while one that ends in three taps is a lesson
 * — WHAT TO DO NEXT. No percentages anywhere. When nothing stood out strongly
 * the headings say "closest to your answers", never "match".
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../navigation/types';
import { colors, fonts } from '../../theme/tokens';
import { sendFeedback } from '../../lib/feedback';
import { DIMENSIONS } from '../../features/careerfinder/dimensions';
import { CLARITY_LABEL, clarityCopy, computeResult, explainFamily, unknownNote, type FamilyScore } from '../../features/careerfinder/scoring';
import { familyFieldOf, familyMetaOf, furtherEducationForTitle, isRegulatedTitle } from '../../features/careerfinder/careerIndex';
import { EDUCATION_NOT_REPLACED, LICENSED_WARNING } from '../../features/careerfinder/educationNote';
import { FAMILY_COUNT } from '../../features/careerfinder/families';
import { LAB_FOR_DIMENSION } from '../../features/careerfinder/labsForDimension';
import { answeredCount, getCareerFinder, resetCareerFinder, setCareerFinderFeedback, setQuestionIndex, toggleSavedFamily, useCareerFinder, useCareerFinderFace, useCareerFinderSaving, type FeedbackAnswer } from '../../features/careerfinder/store';
import { confirmReset, GUEST_RESET_MESSAGE } from './CareerFinderScreen';
import { useGuestWording, useUpsellAllowed } from '../../features/commercial/useTier';
import { Body, Card, CountTag, CtaButton, DimChip, DimensionSpectrum, FinderShell, Lead, RankBadge, SectionLabel, TextLink } from './kit';
import { safeGoBack } from '../../lib/safeGoBack';

// Career Finder decisions (owner, 2026-11-14): CF-A0072 and CF-A0073, his choice of Comp A's wording.
export const RESULTS_LEAD = 'These five audio career families draw most on what you said you would enjoy. Start with the top one.';
export const RESULTS_NOTE = 'These are possibilities to explore, not limits on what you can pursue. Interests change with experience, so your results may change too.';

export function CareerFinderResultsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const rec = useCareerFinder();
  const saving = useCareerFinderSaving();
  // Rulings 2026-12-02: a KNOWN guest's stars and feedback are erased at close
  // (D57), so nothing here is called "saved" for them; and adding a topic is
  // members-only, so step 1 does not send a free learner to add one.
  const guest = useGuestWording().guest;
  const upsell = useUpsellAllowed();
  const face = useCareerFinderFace();
  const result = useMemo(() => computeResult(rec.responses, familyFieldOf), [rec.responses]);
  const strongestCodes = result.strongest.map((d) => d.code);
  const [note, setNote] = useState(rec.feedback?.note ?? '');
  const [meanings, setMeanings] = useState(false);
  // Keep the typed note on the way out (bug hunt 2026-09-30). It saved only on
  // blur, and ‹ back / Android BACK with the keyboard up does not reliably blur
  // first, so the note someone had just written was gone next visit.
  const noteRef = useRef(note);
  noteRef.current = note;
  // The LAST feedback write refused by the device (pattern hunt wave 3,
  // 2026-10-02, class P6): the note under the form said "Saved on this
  // device" whatever happened to the write.
  const [fbUnsaved, setFbUnsaved] = useState(false);
  const keepFeedback = (answer: FeedbackAnswer, text: string) =>
    setCareerFinderFeedback(answer, text).then((ok) => setFbUnsaved(!ok), () => setFbUnsaved(true));
  useEffect(
    () => () => {
      const fb = getCareerFinder().feedback;
      // Leaving: no form left to say "not saved", so the shared notice does.
      if (fb && fb.note !== noteRef.current) setCareerFinderFeedback(fb.answer, noteRef.current, true);
    },
    [],
  );

  // "Match" is a fit claim the answers may not support: when nothing stood
  // out strongly the headings describe proximity instead.
  // A BROAD profile ("Like" on nearly everything) has no standout interests, so
  // it takes the softer heading too — not "STRONGEST MATCHES" (Bug+Hater B1-04).
  const weak = !result.strongest.length || result.strongest[0].score < 0.75 || result.top[0].score < 0.5 || result.clarity === 'broad';
  const lead = result.strongest[0];
  const lab = lead ? LAB_FOR_DIMENSION[lead.code] : null;
  const unexplored = result.ranked.find((f) => result.dims[f.family.dimensions[0]].insufficient) ?? null;

  const openFamily = (id: string) => navigation.navigate('CareerFamily', { id, from: 'results' });
  // Change / retake REPLACE results with the quiz (they alternate at one
  // depth, never stacking) and rewind to Q1. Review keeps the completed state
  // — answers save as they change, and results recompute live — so backing
  // out of a review leaves the finished result intact; only Finish re-freezes.
  const changeAnswers = () => { setQuestionIndex(0); navigation.replace('CareerFinderQuiz'); };
  const retake = () => confirmReset(() => { resetCareerFinder(); setQuestionIndex(0); navigation.replace('CareerFinderQuiz'); }, guest ? GUEST_RESET_MESSAGE : undefined);

  const feedback = (answer: FeedbackAnswer) => void keepFeedback(answer, note);
  const mailFeedback = () => {
    sendFeedback('suggestion', 'Audio Career Finder', {
      Screen: 'Career Finder results',
      'Gave a direction to explore': rec.feedback?.answer ?? '(not answered)',
      'What it misunderstood': note.trim() || '(blank)',
      'Top families': result.top.map((t) => t.family.name).join(' | '),
      'Profile clarity': CLARITY_LABEL[result.clarity],
      'Assessment version': rec.version,
    });
  };

  // A render FUNCTION, not an inline component (perf hunt 2026-10-03). As an
  // arrow component declared in here and used as a JSX tag, every render of
  // this screen minted a NEW component type, so React unmounted and rebuilt every
  // family card — chips, examples, buttons — on each keystroke in the feedback
  // note and on every SAVE / feedback tap. Called as a function, the cards are
  // ordinary elements that React updates in place.
  // `ranked: false` — the "one you may not have considered" card (build 36
  // tester: "it listed DJ as 8"). Its circled number was the family's place in
  // the full ranking (8th), shown on a card that is picked by a different rule
  // (it shares your strongest interest outside your top five), so it read as a
  // rank inside a list of one. That card carries no number; the reason it was
  // picked is said in words underneath.
  const familyCard = ({ item, size, why, ranked = true }: { item: FamilyScore; size: 'large' | 'compact'; why?: string; ranked?: boolean }) => {
    const f = item.family;
    const meta = familyMetaOf(f.id);
    const saved = rec.saved.includes(f.id);
    return (
      <Card key={f.id} tone={size === 'large' ? 'raised' : 'plain'} style={{ gap: 8 }}>
        <View style={styles.cardTop}>
          {ranked ? <RankBadge rank={item.rank} /> : null}
          <Text style={[styles.famName, size === 'compact' && { fontSize: 16, lineHeight: 21 }]} accessibilityRole="header">{f.name}</Text>
          {meta ? <CountTag n={meta.count} /> : null}
        </View>
        {size === 'large' ? <Body>{f.description}</Body> : null}
        <View style={styles.chips}>{f.dimensions.map((c, i) => <DimChip key={c} code={c} dims={result.dims} primary={i === 0} />)}</View>
        {why ? <Text style={styles.why}>{why}</Text> : null}
        {/* DISCLOSE THE GATED ONES (2026-09-17). These three titles were printed
            as plain text with nothing to say that some of them are licensed or
            credentialed occupations — Audiologist, Speech-Language Pathologist
            and Diagnostic Medical Sonographer among them. The hard rule is that
            required education is stated always and every time, and this screen
            is where most people stop. */}
        <Text
          style={styles.examples}
          accessibilityLabel={`For example: ${f.examples
            .map((e) => (isRegulatedTitle(e) ? `${e}, licensed or credentialed occupation` : furtherEducationForTitle(e) ? `${e}, further education required` : e))
            .join(', ')}`}
        >
          <Text style={styles.examplesLabel}>FOR EXAMPLE  </Text>
          {f.examples.map((e, i) => (
            <Text key={e}>
              {i > 0 ? ' · ' : ''}
              {e}
              {isRegulatedTitle(e) || furtherEducationForTitle(e) ? <Text style={styles.gated}> ⚠</Text> : null}
            </Text>
          ))}
        </Text>
        {/* ONE licensing warning everywhere (Comp A text review 2026-11-14, Pattern 6): this
            card, the family page's example list and an expanded title row said nearly the same
            thing three ways. LICENSED_WARNING is the single text; it says more, never less. */}
        {f.examples.some(isRegulatedTitle) ? <Text style={styles.gatedNote}>{LICENSED_WARNING}</Text> : null}
        {/* Degrees and the PE licence too, not only licensed titles (full-app
            run 1, 2026-10-01) — see features/careerfinder/educationNote. */}
        {f.examples.map((e) => {
          const need = furtherEducationForTitle(e);
          return need ? (
            <Text key={`edu-${e}`} style={styles.gatedNote}>
              ⚠ {e}: {need} {EDUCATION_NOT_REPLACED}
            </Text>
          ) : null;
        })}
        <View style={styles.cardActions}>
          <Pressable onPress={() => openFamily(f.id)} style={[styles.actBtn, styles.actExplore]} accessibilityRole="button" accessibilityLabel={`Explore ${f.name}`}>
            <Text style={[styles.actText, { color: colors.green }]}>EXPLORE FAMILY ›</Text>
          </Pressable>
          <Pressable onPress={() => toggleSavedFamily(f.id)} style={[styles.actBtn, saved && styles.actSaved]} accessibilityRole="button" accessibilityState={{ selected: saved }} aria-pressed={saved} accessibilityLabel={guest ? (saved ? `Remove the star from ${f.name}` : `Star ${f.name}. Kept until you close the app.`) : saved ? `Remove ${f.name} from saved` : `Save ${f.name}`}>
            {/* ★ SAVED only when it was (hunt 13, 2026-10-04; K2): on an
                UNREADABLE record the store keeps the ★ in memory and writes
                nothing (`saving` false), so "SAVED" was untrue. */}
            <Text style={[styles.actText, saved && { color: colors.amber }]}>{saved ? (saving ? (guest ? '★ STARRED' : '★ SAVED') : '★ NOT SAVED') : guest ? '☆ STAR' : '☆ SAVE'}</Text>
          </Pressable>
        </View>
      </Card>
    );
  };

  const top2 = result.top.filter((t) => t.rank <= 2);
  const rest = result.top.filter((t) => t.rank > 2);

  // THREE FACES (K2, 2026-10-04): results computed from an empty record are
  // not results. Still reading → say so; could not be read → say so (never
  // an empty profile dressed as "your results"); read and empty → nothing to
  // show yet, and the way to the questions.
  if (face !== 'ready' || answeredCount(rec) === 0) {
    const words =
      face === 'loading'
        ? 'Loading your results…'
        : face === 'unreadable' && answeredCount(rec) === 0
          ? 'Your saved answers and results could not be read on this device, so there is nothing to show yet. Go back and open the Career Finder again to retry.'
          : face === 'ready'
            ? 'No results yet — answer the questions first.'
            : null;
    if (words) {
      return (
        <FinderShell kicker="AUDIO CAREER FINDER · RESULTS" title="Your audio career results" onBack={() => safeGoBack(navigation)} backLabel="Back">
          <Body>{words}</Body>
          {face === 'ready' ? <CtaButton label="START CAREER FINDER" tone="green" onPress={() => navigation.replace('CareerFinderQuiz')} /> : null}
        </FinderShell>
      );
    }
  }

  return (
    <FinderShell kicker="AUDIO CAREER FINDER · RESULTS" title="Your audio career results" onBack={() => safeGoBack(navigation)} backLabel="Back">
      <Lead>{weak ? 'Nothing stood out strongly yet, so these are the families nearest to your answers, not matches. Exploring one will teach you more than the questions did.' : RESULTS_LEAD}</Lead>

      <SectionLabel tone="green">{weak ? 'CLOSEST TO YOUR ANSWERS' : 'STRONGEST MATCHES'}</SectionLabel>
      {top2.map((t) => familyCard({ item: t, size: 'large', why: explainFamily(t.family, result.dims, { rank: t.rank }) }))}

      <Card>
        <View style={styles.profileHead}>
          <SectionLabel tone="cyan">YOUR PROFILE</SectionLabel>
          <Text style={styles.clarity} accessibilityLabel={`Profile clarity: ${CLARITY_LABEL[result.clarity]}`}>{CLARITY_LABEL[result.clarity].toUpperCase()}</Text>
        </View>
        <DimensionSpectrum dims={result.dims} highlight={strongestCodes} />
        <Body>{clarityCopy(result.clarity, result.dims)}</Body>
        {result.strongest.length ? (
          <>
            <Text style={styles.drawn}>Activities you said you would enjoy most</Text>
            <View style={styles.chips}>{result.strongest.map((d) => <DimChip key={d.code} code={d.code} dims={result.dims} />)}</View>
          </>
        ) : null}
        <Pressable onPress={() => setMeanings(!meanings)} hitSlop={6} style={styles.meaningsBtn} accessibilityRole="button" accessibilityState={{ expanded: meanings }} aria-expanded={meanings} accessibilityLabel="What these activities mean">
          <Text style={styles.meaningsText}>WHAT THESE MEAN {meanings ? '▴' : '▾'}</Text>
        </Pressable>
        {meanings ? (
          <>
            {result.strongest.map((d) => <Body key={d.code} muted><Text style={styles.em}>{DIMENSIONS[d.code].label}</Text> — {DIMENSIONS[d.code].measures}</Body>)}
            <Body muted>Each activity is measured by only two questions, so one answer moves its bar a lot. Treat the bars as a sketch of what you said you would enjoy, not a measurement of ability.</Body>
            {/* "1 of 28 answers were …" (Comp A 2026-11-14, must fix): one line, every count
                branched for one vs many — see unknownNote in scoring.ts. */}
            {unknownNote(rec.responses) ? <Body muted>{unknownNote(rec.responses)}</Body> : null}
          </>
        ) : null}
      </Card>

      <SectionLabel>{weak ? 'NEXT CLOSEST' : 'OTHER FAMILIES TO EXPLORE'}</SectionLabel>
      {rest.map((t) => familyCard({ item: t, size: 'compact' }))}

      {result.surprise ? (
        <>
          <SectionLabel tone="cyan">ONE YOU MAY NOT HAVE CONSIDERED</SectionLabel>
          <Body>It shares your strongest interest, in a different part of audio. Many of these families are unfamiliar even to people who work in audio, which is part of why the index exists.</Body>
          {familyCard({ item: result.surprise, size: 'compact', ranked: false, why: lead ? `Shares your strongest interest, ${DIMENSIONS[lead.code].label}, in a field none of your top five touch.` : undefined })}
        </>
      ) : null}

      <Card tone="ok">
        <SectionLabel tone="green">WHAT TO DO NEXT</SectionLabel>
        <NextRow n={1} onPress={() => openFamily(result.top[0].family.id)} a11y={`Open ${result.top[0].family.name}`}>
          {upsell ? (
            <>Open <Text style={styles.em}>{result.top[0].family.name}</Text> and see which Academy topics lead into it.</>
          ) : (
            <>Open <Text style={styles.em}>{result.top[0].family.name}</Text> and add its first topic to your study list.</>
          )}
        </NextRow>
        {lab && lead ? (
          <NextRow n={2} onPress={() => navigation.navigate(lab.route as never)} a11y={`Try the ${lab.title}`}>
            Try a lab that uses <Text style={styles.em}>{DIMENSIONS[lead.code].label}</Text>: {lab.title} — {lab.why}.
          </NextRow>
        ) : null}
        {result.clarity === 'developing' && unexplored ? (
          <NextRow n={3} onPress={() => openFamily(unexplored.family.id)} a11y={`Open ${unexplored.family.name}`}>
            Open one family you said you didn’t know enough about: <Text style={styles.em}>{unexplored.family.name}</Text>.
          </NextRow>
        ) : result.surprise ? (
          <NextRow n={3} onPress={() => openFamily(result.surprise!.family.id)} a11y={`Read about ${result.surprise.family.name}`}>
            Read <Text style={styles.em}>{result.surprise.family.name}</Text>: it shares your strongest interest, in a different part of audio.
          </NextRow>
        ) : null}
        <Body muted>When you have tried one, come back and change any answer. Your results update.</Body>
      </Card>

      <View style={styles.after}>
        <CtaButton label={`BROWSE ALL ${FAMILY_COUNT} FAMILIES`} onPress={() => navigation.navigate('CareerFamilyList')} />
        <SectionLabel>CHANGE OR START OVER</SectionLabel>
        <CtaButton label="CHANGE MY ANSWERS" onPress={changeAnswers} hint="Reopens the questions from the top with your answers kept." />
        <CtaButton label="RESET & START OVER" tone="danger" onPress={retake} a11y="Reset and start over" hint="Clears your answers and results, then restarts from question one. Asks first." />
        <Body muted>{RESULTS_NOTE}</Body>
      </View>

      <Card tone="amber">
        <View style={styles.profileHead}>
          <SectionLabel>FEEDBACK</SectionLabel>
        </View>
        {/* Career Finder decisions (owner, 2026-11-14): CF-A0136 / CF-A0137 — "career family", and the screen reader hears the same question. */}
        <Lead>Did these results give you at least one career family you would explore?</Lead>
        <View style={styles.fbRow} accessibilityRole="radiogroup" accessibilityLabel="Did these results give you at least one career family you would explore">
          {([['yes', 'YES'], ['somewhat', 'SOMEWHAT'], ['no', 'NO']] as const).map(([v, l]) => {
            const on = rec.feedback?.answer === v;
            return (
              <Pressable key={v} onPress={() => feedback(v)} style={[styles.fbBtn, on && styles.fbOn]} accessibilityRole="radio" accessibilityState={{ checked: on }} aria-checked={on} accessibilityLabel={l}>
                <Text style={[styles.fbText, on && { color: colors.amber }]}>{on ? '✓ ' : ''}{l}</Text>
              </Pressable>
            );
          })}
        </View>
        {rec.feedback ? (
          <>
            <Text style={styles.fbLabel}>What did the Career Finder misunderstand? (optional)</Text>
            <TextInput
              value={note}
              onChangeText={setNote}
              onBlur={() => void keepFeedback(rec.feedback!.answer, note)}
              placeholder="Anything it got wrong, missed or named badly."
              placeholderTextColor="#5f6068"
              multiline
              style={styles.fbInput}
              accessibilityLabel="What did the Career Finder misunderstand"
            />
            <Body muted>{fbUnsaved ? 'This device could not save your feedback. It stays on screen for now and will be gone when you close the app. You can still send it to the Academy with the button.' : guest ? 'Kept until you close the app. To send it to the Academy, use the button. It opens your mail app with the answer filled in, and you decide whether to send.' : 'Saved on this device. To send it to the Academy, use the button. It opens your mail app with the answer filled in, and you decide whether to send.'}</Body>
            <CtaButton label="SEND TO THE ACADEMY" onPress={mailFeedback} hint="Opens your mail app. Nothing is sent until you send it." />
          </>
        ) : null}
      </Card>

      <View style={styles.foot}>
        <TextLink label="How this works, and what it does not measure" onPress={() => navigation.navigate('CareerFinderAbout')} />
      </View>
    </FinderShell>
  );
}

function NextRow({ n, onPress, a11y, children }: { n: number; onPress: () => void; a11y: string; children: React.ReactNode }) {
  return (
    <Pressable onPress={onPress} style={styles.nextRow} accessibilityRole="button" accessibilityLabel={a11y}>
      <Text style={styles.nextN}>{n}</Text>
      <Text style={styles.nextText}>{children}</Text>
      <Text style={styles.nextChevron}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  profileHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  clarity: { color: colors.cyanBright, fontFamily: fonts.oswaldSemiBold, fontSize: 11.5, letterSpacing: 1.6 },
  drawn: { color: colors.textPrimary, fontFamily: fonts.barlowSemiBold, fontSize: 14, marginTop: 2 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  em: { color: colors.textPrimary, fontFamily: fonts.barlowSemiBold },
  meaningsBtn: { minHeight: 36, justifyContent: 'center', alignSelf: 'flex-start' },
  meaningsText: { color: colors.textSub, fontFamily: fonts.oswaldMedium, fontSize: 11, letterSpacing: 1.4 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  famName: { flex: 1, color: colors.amber, fontFamily: fonts.oswaldSemiBold, fontSize: 18, lineHeight: 23 },
  why: { color: colors.textSecondary, fontFamily: fonts.barlowMedium, fontSize: 14, lineHeight: 20 },
  examples: { color: colors.textSub, fontFamily: fonts.barlowRegular, fontSize: 13, lineHeight: 18 },
  examplesLabel: { color: colors.amberLabel, fontFamily: fonts.oswaldMedium, fontSize: 10, letterSpacing: 1.4 },
  /** The marker on a gated title, and the line that explains it. Amber rather
   *  than red: this is a real career worth wanting, not a warning off it. */
  gated: { color: '#ffb060' },
  gatedNote: { color: '#ffb060', fontFamily: fonts.barlowRegular, fontSize: 11.5, lineHeight: 16 },
  cardActions: { flexDirection: 'row', gap: 8, marginTop: 2 },
  actBtn: { minHeight: 44, paddingHorizontal: 14, borderRadius: 10, borderWidth: 1, borderColor: colors.hairline, justifyContent: 'center', backgroundColor: '#131315' },
  actExplore: { flex: 1, borderColor: colors.green, backgroundColor: '#173021', alignItems: 'center' },
  actSaved: { borderColor: 'rgba(255,198,77,0.5)', backgroundColor: '#1a150b' },
  actText: { color: colors.textSecondary, fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.2 },
  nextRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, paddingVertical: 4 },
  nextN: { width: 22, height: 22, borderRadius: 11, textAlign: 'center', lineHeight: 21, color: colors.green, borderWidth: 1, borderColor: colors.green, fontFamily: fonts.oswaldSemiBold, fontSize: 12 },
  nextText: { flex: 1, color: colors.textSecondary, fontFamily: fonts.barlowMedium, fontSize: 14.5, lineHeight: 20 },
  nextChevron: { color: colors.green, fontFamily: fonts.oswaldSemiBold, fontSize: 20 },
  after: { gap: 8, marginTop: 4 },
  fbRow: { flexDirection: 'row', gap: 8 },
  fbBtn: { flex: 1, minHeight: 44, borderRadius: 10, borderWidth: 1, borderColor: colors.hairline, alignItems: 'center', justifyContent: 'center', backgroundColor: '#131315' },
  fbOn: { borderColor: colors.amber, backgroundColor: '#241c0c' },
  fbText: { color: colors.textSecondary, fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.2 },
  fbLabel: { color: colors.textSub, fontFamily: fonts.barlowMedium, fontSize: 13.5, marginTop: 2 },
  fbInput: { minHeight: 72, borderRadius: 10, borderWidth: 1, borderColor: colors.hairline, backgroundColor: '#0f0f12', color: colors.textPrimary, fontFamily: fonts.barlowRegular, fontSize: 14.5, padding: 10, textAlignVertical: 'top' },
  foot: { marginTop: 4 },
});
