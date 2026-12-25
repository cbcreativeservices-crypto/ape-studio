/**
 * Lesson 6 — Digital, Networking & Control (owner spec §5.6).
 * Data-driven from data/lesson06.ts; connector cards render ONLY through the
 * shared ConnectorCard (verified records via registry — no facts authored
 * here). Tap-only, retry-until-correct; completion credit marked ONCE when
 * all four knowledge-check questions are genuinely solved
 * (markLabUnit → af_cables/l06_digital, §1.7 honesty).
 */
import { useCallback, useRef, useState } from 'react';
import { AccessibilityInfo, Text, View } from 'react-native';
import { markLabUnit } from '../../../../features/lab/labCompletion';
import { CheckQuestion } from '../../foundations/bits';
import type { ConnectorId } from '../cableTypes';
import { getConnector } from '../data/registry';
import { L06_CHECKS, L06_GROUPS, L06_INKS, L06_LEAD, L06_LESSON, L06_STRIPS } from '../data/lesson06';
import { ConnectorCard, InkLegend, RecognitionStrip, usePrefetchConnectorImages } from './connectorCard';
import { GoDeeper } from '../../foundations/GoDeeper';
import {
  CheckDoneBanner,
  DetailCard,
  Eyebrow,
  LessonBanner,
  OptionChip,
  PrincipleBanner,
  lessonStyles as s,
} from './bits';

export function Lesson06Body() {
  // ── card browser (grouped chips → shared ConnectorCard) ────────────────
  const [groupIdx, setGroupIdx] = useState(0);
  const group = L06_GROUPS[Math.min(groupIdx, L06_GROUPS.length - 1)];
  const [connId, setConnId] = useState<ConnectorId>(L06_GROUPS[0].connectors[0].id);

  const pickGroup = useCallback((idx: number) => {
    setGroupIdx(idx);
    setConnId(L06_GROUPS[Math.min(idx, L06_GROUPS.length - 1)].connectors[0].id);
  }, []);

  const rec = getConnector(connId);
  // Every chip's photo is warmed on mount, so a tap paints at once (perf hunt 2026-10-03).
  usePrefetchConnectorImages(L06_GROUPS.flatMap((g) => g.connectors.map((c) => c.id)));
  /** Recognition-tier record surfaced view-only (sweep 2026-08-15):
   *  identify + purpose only — never assessed. */
  const opticalcon = getConnector('opticalcon_style');

  // ── knowledge check (unit gate) ────────────────────────────────────────
  const solvedRef = useRef(0);
  const [allDone, setAllDone] = useState(false);
  const onSolved = useCallback(() => {
    // CheckQuestion fires onSolved exactly once per question, so the count
    // reaches the full set exactly once — genuine full solve → unit credit
    // (R6c honesty: marked here and nowhere else).
    solvedRef.current += 1;
    // Screen-reader feedback: CheckQuestion's reveal renders silently, so the
    // outcome + progress are announced here (sweep 2026-08-15).
    AccessibilityInfo.announceForAccessibility(
      `Correct. ${Math.min(solvedRef.current, L06_CHECKS.length)} solved.`,
    );
    if (solvedRef.current >= L06_CHECKS.length) {
      setAllDone(true);
      markLabUnit('af_cables', 'l06_digital');
    }
  }, []);

  return (
    <>
      <LessonBanner text={L06_LEAD} />

      <Eyebrow text="THE CONNECTORS — BROWSE ALL TEN" />
      <Text style={s.body}>
        Pick a family, then a connector. A protocol is the data language both devices must speak. A matching plug never proves that they do, so each card says what its port really carries.
      </Text>
      <View style={s.chipWrap}>
        {L06_GROUPS.map((g, i) => (
          <OptionChip key={g.id} label={g.label} active={i === groupIdx} onPress={() => pickGroup(i)} />
        ))}
      </View>
      <View style={s.chipWrap}>
        {group.connectors.map((c) => (
          <OptionChip key={c.id} label={c.chip} active={c.id === connId} onPress={() => setConnId(c.id)} />
        ))}
      </View>
      <InkLegend inks={L06_INKS} />
      {/* ART SLOT: owner-supplied connector artwork mounts inside ConnectorCard
          (its own ART SLOT) once delivered — nothing is drawn here (R3). */}
      {/* Folded on its photo, name and cautions (CF-01, owner 2026-11-15: "build waves 1 thru 3"). */}
      {rec ? <ConnectorCard rec={rec} folded /> : null}
      {opticalcon ? <RecognitionStrip rec={[opticalcon]} title="ALSO RECOGNIZE" /> : null}

      <Eyebrow text="WHAT THE CARDS TEACH" />
      {L06_STRIPS.map((strip) => (
        <DetailCard key={strip.id}>
          <Text style={s.cardTitle}>{strip.title}</Text>
          {/* The first paragraph is the must-know line; the rest folds under
              GO DEEPER (CF-01, owner 2026-11-15: "build waves 1 thru 3").
              Nothing is removed. */}
          <Text style={s.body}>{strip.paras[0]}</Text>
          {strip.paras.length > 1 ? (
            <GoDeeper hint={`${strip.paras.length - 1} more ${strip.paras.length === 2 ? 'paragraph' : 'paragraphs'}`}>
              {strip.paras.slice(1).map((p) => (
                <Text key={p} style={s.body}>
                  {p}
                </Text>
              ))}
            </GoDeeper>
          ) : null}
        </DetailCard>
      ))}

      <PrincipleBanner />

      <Eyebrow text={`KNOWLEDGE CHECK · SOLVE ALL ${L06_CHECKS.length}`} />
      <Text style={s.hint}>If a pick is wrong, try again. Keep going until every question is solved.</Text>
      {L06_CHECKS.map((spec) => (
        <CheckQuestion key={spec.question} spec={spec} onSolved={onSolved} />
      ))}
      {allDone ? (
        <CheckDoneBanner text="Lesson check complete. Protocol, cable class and direction prove that two devices are compatible. A plug that fits does not." />
      ) : null}

      <LessonBanner text={L06_LESSON} />
    </>
  );
}
