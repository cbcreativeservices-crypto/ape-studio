/**
 * Audio Career Finder — one career family (owner brief 2026-09-03; design,
 * learning and industry reviews 2026-09-04).
 *
 * Order is the conversion path: what the work is → how it lines up with the
 * user's answers → START LEARNING (the Academy bridge, with a START HERE
 * shortlist so there is one obvious first step) → reference facts → common
 * entry points → every title in the family. Families with licensed titles
 * carry a plain statement that Academy study is not a route to any licence,
 * above the learning card, before anyone taps a topic.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { RootStackParamList } from '../../navigation/types';
import { colors, fonts } from '../../theme/tokens';
import { sendFeedback } from '../../lib/feedback';
import { OFFICIAL_TOPIC_NAMES, officialTopicName } from '../../data/officialTopicNames';
import { furtherEducationForTitle, isRegulatedTitle } from '../../features/careerfinder/careerIndex';
import { fetchV3CurriculumStrict, flattenV3 } from '../../data/v3Curriculum';
import { isFreeEnrollGs, removeTopic, toggleTopic, useEnrollment } from '../../features/enrollment/enrollmentStore';
import { useEnrollGate } from '../../features/commercial/MembershipGate';
import { useEnrollmentProgress } from '../../features/enrollment/enrollmentProgress';
import { COREQ_TOPIC_GS } from '../awards/awardsData';
import { notify } from '../../lib/confirm';
import { useGuestWording, useUpsellAllowed } from '../../features/commercial/useTier';
import { computeResult, explainFamily } from '../../features/careerfinder/scoring';
import { CAREER_INDEX_VERSION, CENTRALITY, careersInFamily, centralitySplit, entryPoints, familyFieldOf, familyView, type Career } from '../../features/careerfinder/careerIndex';
import { answeredCount, toggleSavedFamily, useCareerFinder, useCareerFinderSaving } from '../../features/careerfinder/store';
import { EDUCATION_NOT_REPLACED, LICENSED_WARNING, PREPARATION_ROUTES_NOTE, educationChip, prepForDisplay } from '../../features/careerfinder/educationNote';
import { Body, Card, CentralityChip, CtaButton, DimChip, FinderShell, Lead, LinkRow, SaveStar, SectionLabel, TextLink } from './kit';
import { safeGoBack } from '../../lib/safeGoBack';

const PAGE = 12;
const START_HERE = 3;
/** A repeat tap on the SAME topic row inside this window is ignored — the
 *  Enrollments row's BULK_REPEAT_MS, for the same reason (the row toggles). */
const ROW_REPEAT_MS = 700;

export function CareerFamilyScreen() {
  // Members never see "free" / membership marketing (owner 2026-09-29).
  // Free/member copy on the shared tier (final round A, 2026-10-02).
  const upsell = useUpsellAllowed();
  // A KNOWN guest's star is erased at close (D57): never "saved" (rulings 2026-12-02).
  const guest = useGuestWording().guest;
  const navigation = useNavigation();
  const { params } = useRoute<RouteProp<RootStackParamList, 'CareerFamily'>>();
  const fam = familyView(params.id);
  const rec = useCareerFinder();
  const hasResults = rec.completed && answeredCount(rec) > 0;
  const result = useMemo(() => (hasResults ? computeResult(rec.responses, familyFieldOf) : null), [hasResults, rec.responses]);
  const rank = result?.ranked.find((r) => r.family.id === params.id)?.rank ?? null;
  const careers = useMemo(() => careersInFamily(params.id), [params.id]);
  const entries = useMemo(() => entryPoints(params.id), [params.id]);
  const split = useMemo(() => centralitySplit(params.id), [params.id]);
  const licensed = careers.some((c) => c.regulated);
  const [shown, setShown] = useState(PAGE);
  const [openId, setOpenId] = useState<string | null>(null);
  const [allTopics, setAllTopics] = useState(false);
  const saved = rec.saved.includes(params.id);
  const saving = useCareerFinderSaving();

  // Live topic names (gs → official name, never "Topic gsN") + the enrollment
  // list for the + / ✓ affordance, exactly the Explore tree's gesture.
  // STRICT read with a state (on-screen check 2026-11-14, follow-up to the owner's "assign an agent
  // in the background to work on this"): with the lenient read a failed catalog fetch looked like
  // "no names", and START HERE showed officialTopicName()'s last-resort "this topic" three times —
  // a placeholder a learner could tap. A topic with no real name is now not drawn at all; one
  // plain line says the names could not load and offers to try again.
  const [names, setNames] = useState<Map<number, string>>(new Map());
  const [namesState, setNamesState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [namesTry, setNamesTry] = useState(0);
  useEffect(() => {
    let alive = true;
    setNamesState('loading');
    fetchV3CurriculumStrict().then(
      (fields) => {
        if (!alive) return;
        setNames(new Map(flattenV3(fields).map((t) => [t.gs, t.name] as const)));
        setNamesState(fields.length ? 'ready' : 'failed');
      },
      () => { if (alive) setNamesState('failed'); },
    );
    return () => { alive = false; };
  }, [namesTry]);
  /** A real name for the row, or null: never the "this topic" stand-in. */
  const topicRowName = (gs: number): string | null => {
    const n = officialTopicName(gs, names.get(gs));
    return n === 'this topic' && !OFFICIAL_TOPIC_NAMES[gs] ? null : n;
  };
  const enrolled = useEnrollment();
  const enrolledGs = useMemo(() => new Set(enrolled.map((e) => e.gs)), [enrolled]);
  /**
   * THE ENROLLMENTS LOCK, MIRRORED (evening hunt 2, 2026-10-02). These rows
   * toggle, and nothing here knew which topics may not leave the list: a tap
   * on DAW Fundamentals (gs3970, a free topic, in the DAWs family) or on a
   * required co-requisite still under 100% (gs4370, in four families' START
   * HERE three) REMOVED it — the Enrollments row refuses exactly that with
   * "This topic stays". Same rule, same words: free topics always stay; a
   * core stays until complete (an unread progress map reads 0%, so it stays).
   * And a double tap no longer adds then removes (Enrollments' repeat guard).
   */
  const coreGsHere = useMemo(() => (familyView(params.id)?.topicGs ?? []).filter((gs) => COREQ_TOPIC_GS.includes(gs)), [params.id]);
  const coreProg = useEnrollmentProgress(coreGsHere);
  const lastRowTap = useRef<{ gs: number; at: number }>({ gs: -1, at: 0 });
  const { guardEnroll } = useEnrollGate();
  const tapTopic = (gs: number) => {
    const coreLocked = COREQ_TOPIC_GS.includes(gs) && (coreProg.get(gs)?.pct ?? 0) < 100;
    if (enrolledGs.has(gs) && (coreLocked || isFreeEnrollGs(gs))) {
      notify(
        'This topic stays',
        coreLocked
          ? 'This is a required topic, so it stays in your list until you complete it.'
          : 'This topic is always part of your list.',
      );
      return;
    }
    const now = Date.now();
    if (lastRowTap.current.gs === gs && now - lastRowTap.current.at < ROW_REPEAT_MS) return;
    lastRowTap.current = { gs, at: now };
    // Removing is never gated; ADDING is for members (owner 2026-10-11) — a
    // non-member's tap changes nothing and the members-only popup says why.
    if (enrolledGs.has(gs)) removeTopic(gs);
    else guardEnroll(() => toggleTopic(gs), [gs]);
  };

  if (!fam) {
    return (
      <FinderShell kicker="AUDIO CAREER FINDER" title="Career family" onBack={() => safeGoBack(navigation)}>
        <Body>This family is not in the current index. Go back and choose another.</Body>
      </FinderShell>
    );
  }

  const addedHere = fam.topicGs.filter((gs) => enrolledGs.has(gs));
  const topicsToShow = allTopics ? fam.topicGs : fam.topicGs.slice(0, START_HERE);
  const studyNow = () => {
    const gs = addedHere[0] ?? fam.topicGs[0];
    // popTo, not navigate: 'Study' is a tab INSIDE the root 'Main' route, so
    // navigate('Study') from this root-stack screen is unhandled (the button was
    // dead — Bug+Hater night B1-01), and navigate('Main') would PUSH a second tab
    // shell under React Navigation 7. Same idiom as EnrollmentScreen's goStudy.
    (navigation as unknown as { popTo: (name: string, params?: object) => void }).popTo('Main', {
      screen: 'Study',
      params: { screen: 'Dashboard', params: { focusGs: gs } },
    });
  };
  /**
   * ⛔ popTo, NOT navigate (2026-09-23 overnight hunt).
   *
   * Both call sites used `navigate('CareerFinder')`. Under React Navigation 7
   * NAVIGATE reuses only the FOCUSED route, so an existing CareerFinder lower
   * in the stack is ignored and a SECOND copy is pushed: the stack becomes
   * CareerFinder -> CareerFamilyList -> CareerFamily -> CareerFinder, and the
   * reader needs three backs to leave what looks like one screen. This same
   * file already gets it right for 'Main' a few lines up, with the same
   * warning written on it.
   *
   * Returning to the existing instance loses nothing: the Career Finder keeps
   * its answers in a STORE, not component state, and carries its own
   * "RESET & START OVER" for an actual retake. popTo also adds the route if it
   * is somehow not in the stack, so an entry from elsewhere still works.
   */
  const goToFinder = () =>
    (navigation as unknown as { popTo: (name: string) => void }).popTo('CareerFinder');
  /**
   * popTo for the curriculum too (evening hunt 2026-10-02) — the same RN7 rule
   * as goToFinder. The Finder is reached from the Explore page OF the Awards
   * pager, so `navigate('Awards')` from here pushed a SECOND pager over
   * Awards -> CareerFinder -> CareerFamily, and its back led into the Finder
   * again. popTo returns to that pager (still on Explore, where the Finder was
   * opened) and adds one when there is none (opened from Home).
   */
  const openCurriculum = () =>
    (navigation as unknown as { popTo: (name: string, params?: object) => void }).popTo('Awards', { category: 'curriculum' });

  const correction = () => sendFeedback('correction', fam.name, { Screen: 'Career family', 'Family id': fam.id, 'Index version': CAREER_INDEX_VERSION });

  return (
    <FinderShell
      kicker={`CAREER FAMILY · ${fam.count} TITLES`}
      title={fam.name}
      onBack={() => safeGoBack(navigation)}
      backLabel={params.from === 'results' ? 'Back to results' : params.from === 'browse' ? 'Back to all families' : 'Back'}
      headerRight={<SaveStar saved={saved} onPress={() => toggleSavedFamily(fam.id)} name={fam.name} guest={guest} />}
    >
      {rank != null && rank <= 5 ? <Text style={styles.rankLine}>RANKED #{rank} FOR YOU</Text> : rank != null && rank <= 10 ? <Text style={[styles.rankLine, { color: colors.textMuted }]}>IN YOUR TOP TEN</Text> : null}
      {/* The ★ on an UNREADABLE record is kept in memory only (hunt 13,
          2026-10-04; K2): the store writes nothing over a record it could not
          read, so the filled star must not pass for a saved family. */}
      {saved && !saving ? <Text style={[styles.rankLine, { color: colors.amber }]}>STARRED — NOT SAVED ON THIS DEVICE</Text> : null}
      {saved && saving && guest ? <Text style={[styles.rankLine, { color: colors.amber }]}>STARRED — KEPT UNTIL YOU CLOSE THE APP</Text> : null}
      <Lead>{fam.description}</Lead>

      {result ? (
        <Card tone="raised">
          <SectionLabel tone="cyan">HOW IT LINES UP WITH YOUR ANSWERS</SectionLabel>
          <Body>{explainFamily(fam, result.dims, { rank: rank ?? undefined })}</Body>
          <View style={styles.chips}>{fam.dimensions.map((c, i) => <DimChip key={c} code={c} dims={result.dims} primary={i === 0} />)}</View>
        </Card>
      ) : (
        <Card>
          {/* "leans on" → "draws on" (Comp A text review 2026-11-14, Pattern 1, CF-A0173). */}
          <SectionLabel>THE ACTIVITIES IT DRAWS ON</SectionLabel>
          <View style={styles.chips}>{fam.dimensions.map((c, i) => <DimChip key={c} code={c} primary={i === 0} />)}</View>
          <Body muted>Main activity first. Take the Career Finder to see how your own interests line up with them.</Body>
        </Card>
      )}

      {licensed ? (
        <Card tone="amber">
          <SectionLabel>LICENSED OR CREDENTIALED PROFESSIONS IN THIS FAMILY</SectionLabel>
          {/* Split into short sentences (Comp A 2026-11-14, CF-A0176); every requirement word is kept. */}
          <Body>Some titles here are licensed, credentialed or restricted-entry occupations (marked LICENSED below). Academy topics teach the audio and acoustics knowledge those fields draw on. They are not a route to any license, clinical credential, bar admission or security clearance. Completing them does not qualify anyone to practice. Check the licensing body where you live.</Body>
        </Card>
      ) : null}

      <Card tone="ok">
        <SectionLabel tone="green">{licensed ? 'AUDIO KNOWLEDGE THAT SUPPORTS THIS FAMILY' : 'START LEARNING IN THE ACADEMY'}</SectionLabel>
        {/* One name when field and subject match: "AI Audio › AI Audio" read like a glitch
            (Comp A 2026-11-14, CF-D0101). Which field/subject a family maps to is the owner's call. */}
        <Text style={styles.pathLine}>{fam.field === fam.subject ? fam.field : `${fam.field} › ${fam.subject}`}</Text>
        {fam.topicGs.length ? (
          <>
            {/* CORRECTED 2026-09-17. This said "the first free topics are open to
                everyone", which a pass-3 check measured as false on 42 of 42
                families AS DISPLAYED: only gs3060 and gs3970 are free, gs3060
                appears in no family at all, and the one family containing gs3970
                has it at index 4 while this list shows the first three. So the
                default view of every single family showed zero free topics under
                a line promising some. Adding to the study list IS free and does
                work for everyone, which is what the sentence now says and all it
                says. ⛔ SUPERSEDED 2026-10-11: enrolling is members-only
                (useEnrollGate) — "adding is free" became untrue; toddler pass
                2026-10-13 rewrote the line. */}
            <Body muted>{!upsell
              ?'These Academy topics lead into this family. Tap one to add it to your study list.'
              : 'These Academy topics lead into this family. Adding topics to your study list is for Academy members.'}</Body>
            <Text style={styles.startHere}>START HERE</Text>
            {topicsToShow.map((gs) => {
              const on = enrolledGs.has(gs);
              const name = topicRowName(gs);
              if (!name) return null;
              return (
                <Pressable key={gs} hitSlop={8} style={styles.topicRow} onPress={() => tapTopic(gs)} accessibilityRole="button" accessibilityState={{ selected: on }} aria-pressed={on} accessibilityLabel={on ? `Remove ${name} from your study list` : `Add ${name} to your study list`}>
                  <Text style={[styles.topicCheck, on && { color: colors.green }]}>{on ? '✓' : '+'}</Text>
                  <Text style={[styles.topicText, on && { color: '#7dffa1' }]}>{name}</Text>
                </Pressable>
              );
            })}
            {topicsToShow.some((gs) => !topicRowName(gs)) ? (
              namesState === 'loading' ? (
                <Text style={styles.topicNote} accessibilityLiveRegion="polite">Loading topic names…</Text>
              ) : (
                <>
                  <Text style={styles.topicNote} accessibilityLiveRegion="polite">Some topic names couldn’t be loaded. Check your connection, then try again.</Text>
                  <TextLink label="Try again" onPress={() => setNamesTry((n) => n + 1)} muted />
                </>
              )
            ) : null}
            {fam.topicGs.length > START_HERE ? (
              <TextLink label={allTopics ? 'Show fewer' : `Show ${fam.topicGs.length - START_HERE} more topic${fam.topicGs.length - START_HERE === 1 ? '' : 's'}`} onPress={() => setAllTopics(!allTopics)} muted />
            ) : null}
            {addedHere.length ? (
              <CtaButton label={`STUDY ${addedHere.length} TOPIC${addedHere.length === 1 ? '' : 'S'} NOW ›`} tone="green" onPress={studyNow} hint="Opens your Study Dashboard at the first topic you added" />
            ) : null}
            <TextLink label="Open the full curriculum" onPress={openCurriculum} />
          </>
        ) : (
          <>
            <Body muted>The subject above is the place to begin; its topics are listed on the Explore page.</Body>
            <CtaButton label="OPEN THE CURRICULUM" onPress={openCurriculum} hint="Opens the Explore page with every subject" />
          </>
        )}
      </Card>

      <Card>
        {/* The list holds job titles (Comp A 2026-11-14, Pattern 3, CF-A0192). */}
        <SectionLabel>EXAMPLE TITLES</SectionLabel>
        {/* DISCLOSE THE GATED ONES (2026-09-17, pass 5). These are canonical
            titles — Audiologist, Speech-Language Pathologist, Entertainment
            Rigger, Music Therapist — and ten of them across the families are
            licensed occupations. They were printed bare, fifty lines above this
            same screen's own LICENSED badge and warning, which only appears
            once a career row is expanded. Pass 2 fixed the RESULTS screen and
            missed this one. */}
        {fam.examples.map((e) => (
          <Text key={e} style={styles.example}>
            ▸ {e}
            {isRegulatedTitle(e) || furtherEducationForTitle(e) ? <Text style={styles.exampleGated}> ⚠</Text> : null}
          </Text>
        ))}
        {/* The one licensing warning (Comp A 2026-11-14, Pattern 6) — see LICENSED_WARNING. */}
        {fam.examples.some(isRegulatedTitle) ? <Text style={styles.exampleGatedNote}>{LICENSED_WARNING}</Text> : null}
        {/* Degrees and the PE licence too (full-app run 1, 2026-10-01). */}
        {fam.examples.map((e) => {
          const need = furtherEducationForTitle(e);
          return need ? (
            <Text key={`edu-${e}`} style={styles.exampleGatedNote}>
              ⚠ {e}: {need} {EDUCATION_NOT_REPLACED}
            </Text>
          ) : null;
        })}
        <SectionLabel>WHERE THE WORK HAPPENS</SectionLabel>
        <Body>{fam.settings.map((s, i) => (i === 0 ? s.charAt(0).toUpperCase() + s.slice(1) : s)).join(' · ')}</Body>
        <SectionLabel>HOW CENTRAL AUDIO IS</SectionLabel>
        <View style={styles.chips}>
          {(['core', 'specialized', 'enabled'] as const).filter((k) => split[k] > 0).map((k) => <CentralityChip key={k} value={k} count={split[k]} />)}
        </View>
        {fam.sources.length ? <Text style={styles.sources}>Titles cross-checked against public listings from {fam.sources.join(', ')}. None of them reviewed or endorsed this index. See How this works.</Text> : null}
      </Card>

      {entries.length ? (
        <View style={{ gap: 8 }}>
          <SectionLabel>COMMON ENTRY POINTS</SectionLabel>
          <Body muted>Titles in this family that usually need the least formal preparation to get started.</Body>
          {entries.map((c) => <CareerRow key={c.id} c={c} open={openId === c.id} onToggle={() => setOpenId(openId === c.id ? null : c.id)} />)}
        </View>
      ) : null}

      <View style={{ gap: 8 }}>
        {/* Comp A 2026-11-14: CF-A0201 ("titles", as the next line says) and CF-A0202 ("Grand Audio
            Career Index" appeared nowhere else; filler "actually"). */}
        <SectionLabel>BROWSE TITLES IN THIS FAMILY</SectionLabel>
        <Body muted>{careers.length} titles in this family. Some are the same job under different names, seniority levels or employers, because that is how people in the industry name them.</Body>
        {careers.slice(0, shown).map((c) => <CareerRow key={c.id} c={c} open={openId === c.id} onToggle={() => setOpenId(openId === c.id ? null : c.id)} />)}
        {shown < careers.length ? (
          <CtaButton label={`SHOW ${Math.min(PAGE * 2, careers.length - shown)} MORE · ${careers.length - shown} LEFT`} onPress={() => setShown(shown + PAGE * 2)} />
        ) : null}
      </View>

      <View style={styles.after}>
        {/* Primary return follows where the user came from, so it mirrors the
            header back rather than pushing a new screen: from results/list a
            plain goBack; from elsewhere a jump to results (if any) or the
            Finder. */}
        {params.from === 'results' ? (
          <CtaButton label="BACK TO RESULTS" tone="green" onPress={() => safeGoBack(navigation)} />
        ) : params.from === 'browse' ? (
          <CtaButton label="BACK TO ALL FAMILIES" tone="green" onPress={() => safeGoBack(navigation)} />
        ) : hasResults ? (
          <CtaButton label="SEE MY RESULTS" tone="green" onPress={() => navigation.navigate('CareerFinderResults')} />
        ) : (
          <CtaButton label="TAKE THE CAREER FINDER" tone="green" onPress={goToFinder} />
        )}
        <LinkRow>
          {hasResults ? <TextLink label="Back to the Career Finder" onPress={goToFinder} muted /> : null}
          <TextLink label="Suggest a correction" onPress={correction} muted a11y="Suggest a correction. Opens your mail app with this family named." />
        </LinkRow>
      </View>
    </FinderShell>
  );
}

function CareerRow({ c, open, onToggle }: { c: Career; open: boolean; onToggle: () => void }) {
  // Disclosed on the COLLAPSED row too (owner 2026-10-02): a PE licence or a
  // graduate degree was invisible until the row was expanded.
  const edu = educationChip(c);
  return (
    <View style={styles.careerCard}>
      <Pressable onPress={onToggle} style={styles.careerRow} accessibilityRole="button" accessibilityState={{ expanded: open }} aria-expanded={open} accessibilityLabel={`${c.title}, ${CENTRALITY[c.centrality].label}${c.regulated ? ', licensed or credentialed occupation' : ''}${edu === 'PE LICENSE' ? ', Professional Engineer license commonly required' : edu ? ', degree required' : ''}`}>
        <Text style={styles.careerChevron}>{open ? '▾' : '▸'}</Text>
        <Text style={styles.careerTitle} numberOfLines={2}>{c.title}</Text>
        <View style={styles.tags}>
          {c.regulated ? <View style={styles.lic}><Text style={styles.licText}>LICENSED</Text></View> : null}
          {edu ? <View style={styles.lic}><Text style={styles.licText}>{edu}</Text></View> : null}
          <CentralityChip value={c.centrality} />
        </View>
      </Pressable>
      {open ? (
        <View style={styles.careerBody}>
          {c.alternates.length ? <Text style={styles.detail}><Text style={styles.detailLabel}>ALSO CALLED  </Text>{c.alternates.join(' · ')}</Text> : null}
          <Text style={styles.detail}><Text style={styles.detailLabel}>KIND OF ROLE  </Text>{c.titleClass} · {c.orientation}</Text>
          <Text style={styles.detail}><Text style={styles.detailLabel}>HOW PEOPLE WORK  </Text>{c.workModel}</Text>
          <Text style={styles.detail}><Text style={styles.detailLabel}>TYPICAL PREPARATION  </Text>{prepForDisplay(c.preparation)}</Text>
          <Text style={styles.detail}><Text style={styles.detailLabel}>AUDIO IN THIS ROLE  </Text>{CENTRALITY[c.centrality].explain}</Text>
          {c.regulated ? <Text style={[styles.detail, { color: '#ffb060' }]}>{LICENSED_WARNING}</Text> : null}
          {c.professionalEngineer ? <Text style={[styles.detail, { color: '#ffb060' }]}>⚠ In many places, offering engineering services to the public or stamping reports with an engineer’s seal requires a Professional Engineer license.</Text> : null}
          {/* "Common pathways are described, not mandatory requirements" could be read as softening a
              required credential (Comp A 2026-11-14, CF-A0219). Owner rule: "we must be clear when
              other education — degrees, certifications, etc. — is required for careers. always.
              every time." The line now says plainly that a stated requirement IS required. */}
          <Text style={[styles.detail, { color: colors.textMuted }]}>{c.status}. {PREPARATION_ROUTES_NOTE}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  rankLine: { color: colors.green, fontFamily: fonts.oswaldSemiBold, fontSize: 11.5, letterSpacing: 1.8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  example: { color: colors.textSecondary, fontFamily: fonts.barlowMedium, fontSize: 15, lineHeight: 22 },
  exampleGated: { color: '#ffb060' },
  exampleGatedNote: { fontFamily: fonts.barlowRegular, fontSize: 12, lineHeight: 17, color: '#ffb060', marginTop: 6 },
  pathLine: { color: colors.textPrimary, fontFamily: fonts.oswaldMedium, fontSize: 15 },
  startHere: { color: colors.green, fontFamily: fonts.oswaldSemiBold, fontSize: 10.5, letterSpacing: 1.8, marginTop: 2 },
  topicRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', paddingVertical: 4, minHeight: 32 },
  topicCheck: { fontFamily: fonts.oswaldSemiBold, fontSize: 15, lineHeight: 22, color: colors.textSub, width: 14, textAlign: 'center' },
  topicNote: { color: colors.textMuted, fontFamily: fonts.barlowRegular, fontSize: 13, lineHeight: 18 },
  topicText: { flex: 1, fontFamily: fonts.barlowMedium, fontSize: 14.5, lineHeight: 22, color: colors.textPrimary },
  sources: { color: colors.textMuted, fontFamily: fonts.barlowRegular, fontSize: 12, lineHeight: 16 },
  careerCard: { backgroundColor: '#161616', borderWidth: 1, borderColor: '#232323', borderRadius: 9, overflow: 'hidden' },
  careerRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, paddingVertical: 8, paddingHorizontal: 12 },
  careerChevron: { fontFamily: fonts.oswaldSemiBold, fontSize: 14, color: colors.textSub, width: 12 },
  careerTitle: { flex: 1, fontFamily: fonts.barlowMedium, fontSize: 15, lineHeight: 20, color: colors.textPrimary },
  tags: { alignItems: 'flex-end', gap: 4 },
  lic: { borderWidth: 1, borderColor: 'rgba(255,138,30,.6)', borderRadius: 6, paddingHorizontal: 7, paddingVertical: 3, backgroundColor: '#2a1706' },
  licText: { color: '#ffb060', fontFamily: fonts.oswaldMedium, fontSize: 10, letterSpacing: 1 },
  careerBody: { paddingHorizontal: 14, paddingBottom: 12, paddingTop: 4, gap: 5, borderTopWidth: 1, borderTopColor: '#1e1e1e' },
  detail: { color: colors.textSub, fontFamily: fonts.barlowRegular, fontSize: 13.5, lineHeight: 19 },
  detailLabel: { color: colors.amberLabel, fontFamily: fonts.oswaldMedium, fontSize: 10, letterSpacing: 1.3 },
  after: { gap: 8, marginTop: 4 },
});
