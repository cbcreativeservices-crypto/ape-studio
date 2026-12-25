/**
 * Lesson 7 — Power Connectors & Electrical Safety (owner spec §5.7).
 * Data-driven from data/lesson07.ts + the verified power records; matches the
 * Lesson 1 exemplar: tap-only, retry-until-correct, and completion credit
 * marked ONLY when all four knowledge-check questions are genuinely solved
 * (markLabUnit → af_cables/l07_power — the persisted SAFETY_UNITS belong to
 * Lesson 12, never here).
 *
 * Tone mandate: visually clear and serious, never frightening. Sections:
 * (a) AC mains vs low-voltage DC + the three conductor roles (mains_wall
 *     record is the single source; identification only — no wiring guidance),
 * (b) card browser over the 10 core power records (shared ConnectorCard),
 * (c) the never list — prohibited practices as flat statements,
 * (d) qualified-person recognition (view-only; tier badge draws the boundary).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, StyleSheet, Text, View } from 'react-native';
import { markLabUnit } from '../../../../features/lab/labCompletion';
import { colors, fonts } from '../../../../theme/tokens';
import { CheckQuestion } from '../../foundations/bits';
import type { ConnectorId } from '../cableTypes';
import { CONNECTOR_INKS, type ConnectorInk } from '../connectorInks';
import {
  L07_CHECKS,
  L07_DONE,
  L07_INKS,
  L07_LEAD,
  L07_LESSON,
  NEVER_ITEMS,
  POWER_GROUPS,
  QP_CONNECTORS,
  QP_LEAD,
  type L07Group,
  type L07GroupId,
} from '../data/lesson07';
import { getConnector } from '../data/registry';
import { NemaPlugFace } from '../art/plugs';
import { ExpandableFigure } from '../../kit/ExpandableFigure';
import {
  CheckDoneBanner,
  DetailCard,
  Eyebrow,
  LessonBanner,
  OptionChip,
  PrincipleBanner,
  lessonStyles as s,
} from './bits';
import { ConnectorCard, InkLegend, usePrefetchConnectorImages } from './connectorCard';
import { GoDeeper } from '../../foundations/GoDeeper';

/** How many never-list rules show before the fold (CF-01). */
export const NEVER_SHOWN = 4;

function NeverRow({ text }: { text: string }) {
  return (
    <View style={st.neverRow}>
      <Text style={st.neverGlyph}>✕</Text>
      <Text style={st.neverText}>{text}</Text>
    </View>
  );
}

export function Lesson07Body() {
  // ── (a) conductor-role explorer — the mains_wall record is the ONE source ──
  const mains = getConnector('mains_wall');
  const roles = mains?.pinouts[0]?.contacts ?? [];
  const [roleIdx, setRoleIdx] = useState(0);
  const role = roles[roleIdx];

  // ── (b) power connector browser ────────────────────────────────────────────
  const [groupId, setGroupId] = useState<L07GroupId>('wall_iec');
  const group = POWER_GROUPS.find((g) => g.id === groupId) ?? POWER_GROUPS[0];
  const [connId, setConnId] = useState<ConnectorId>('mains_wall');
  const rec = getConnector(connId);
  // Every chip's photo is warmed on mount, so a tap paints at once (perf hunt 2026-10-03).
  usePrefetchConnectorImages([...POWER_GROUPS.flatMap((g) => g.connectors.map((e) => e.id)), ...QP_CONNECTORS.map((e) => e.id)]);

  const selectGroup = useCallback((g: L07Group) => {
    setGroupId(g.id);
    const first = g.connectors[0];
    if (first) setConnId(first.id);
  }, []);

  // ── (d) qualified-person recognition (view-only) ───────────────────────────
  const [qpId, setQpId] = useState<ConnectorId>('nema_twist_lock');
  const qpRec = getConnector(qpId);

  // ── knowledge check → unit credit ──────────────────────────────────────────
  const [solvedFlags, setSolvedFlags] = useState<boolean[]>(() => L07_CHECKS.map(() => false));
  const marked = useRef(false);
  const allSolved = solvedFlags.every(Boolean);

  // CheckQuestion fires onSolved exactly once per question, so a plain
  // counter is exact (lesson12 idiom) — it exists only so the announcement
  // below can carry progress without side effects inside the state updater.
  const solvedCountRef = useRef(0);
  const solveOne = useCallback((idx: number) => {
    solvedCountRef.current += 1;
    // Screen-reader feedback: CheckQuestion's reveal renders silently, so the
    // outcome + progress are announced here (sweep 2026-08-15).
    AccessibilityInfo.announceForAccessibility(
      `Correct. ${Math.min(solvedCountRef.current, L07_CHECKS.length)} solved.`,
    );
    setSolvedFlags((prev) => {
      if (prev[idx]) return prev;
      const next = prev.slice();
      next[idx] = true;
      return next;
    });
  }, []);

  useEffect(() => {
    if (allSolved && !marked.current) {
      marked.current = true;
      // Genuine solve of ALL FOUR safety questions → lesson unit credit
      // (§1.7 honesty: marked here and nowhere else; never on view/mount).
      markLabUnit('af_cables', 'l07_power');
    }
  }, [allSolved]);

  return (
    <>
      <PrincipleBanner />

      {/* ── (a) AC mains vs low-voltage DC ─────────────────────────────────── */}
      <Eyebrow text="TWO KINDS OF POWER" />
      <View style={{ gap: 8 }}>
        {L07_LEAD.map((k) => (
          <DetailCard key={k.title}>
            <Text style={s.cardHead}>{k.title}</Text>
            <Text style={s.body}>{k.body}</Text>
          </DetailCard>
        ))}
      </View>

      <Eyebrow text="THREE CONDUCTORS, THREE ROLES" />
      <Text style={s.body}>
        Every grounded power cord has the same three conductors, each with its own job. Tap each contact of the wall plug to identify its job. Here you learn to identify them, not to wire them.
      </Text>
      {/* ART SLOT: owner-supplied NEMA 5-15 plug-face illustration (narrow
          blade / wide blade / round pin, labeled) mounts here — the tappable
          contact chips below carry the interaction on their own. */}
      {roles.length ? (
        <>
          {/* CODE-DRAWN plug face beside the slot (fix pass 2026-10-16):
              tap a blade or the pin, or a chip — one shared selection. */}
          <ExpandableFigure
            aspect={340 / 196}
            title="NEMA 5-15 PLUG FACE"
            render={(w) => <NemaPlugFace width={w} labels={roles.map((c) => c.label)} selected={roleIdx} onSelect={setRoleIdx} />}
          />
          <View style={s.chipWrap}>
            {roles.map((c, i) => (
              <OptionChip key={c.label} label={c.label.toUpperCase()} active={i === roleIdx} onPress={() => setRoleIdx(i)} />
            ))}
          </View>
          {role ? (
            <DetailCard>
              <View style={st.inkRow}>
                <View style={[st.inkDot, { backgroundColor: CONNECTOR_INKS[role.ink as ConnectorInk] ?? colors.textSub }]} />
                <Text style={[s.cardTitle, { flex: 1 }]}>{role.role}</Text>
              </View>
              {role.note ? <Text style={s.body}>{role.note}</Text> : null}
              <Text style={s.hint}>Identification only — cord wiring and plug termination are jobs for a qualified person only.</Text>
            </DetailCard>
          ) : null}
        </>
      ) : null}

      {/* ── (b) card browser over the 10 core power records ────────────────── */}
      <Eyebrow text="POWER CONNECTOR BROWSER · 10 CONNECTORS" />
      <Text style={s.body}>
        Ten power connectors in three families. Pick a family, then a connector — and read each card’s cautions before
        anything else.
      </Text>
      <View style={s.chipWrap}>
        {POWER_GROUPS.map((g) => (
          <OptionChip key={g.id} label={g.label} active={g.id === groupId} onPress={() => selectGroup(g)} />
        ))}
      </View>
      <Text style={s.hint}>{group.blurb}</Text>
      <View style={s.chipWrap}>
        {group.connectors.map((e) => (
          <OptionChip key={e.id} label={e.chip} active={e.id === connId} onPress={() => setConnId(e.id)} />
        ))}
      </View>
      <InkLegend inks={L07_INKS} />
      {/* Folded on its photo, name and cautions; the ⚠ cautions stay open
          (CF-01, owner 2026-11-15: "build waves 1 thru 3"). */}
      {rec ? <ConnectorCard rec={rec} folded /> : null}

      {/* ── (c) the never list ─────────────────────────────────────────────── */}
      <Eyebrow text="THE NEVER LIST" />
      <View style={st.neverCard}>
        <Text style={st.neverTitle} accessibilityRole="header">
          THESE ARE NEVER ACCEPTABLE
        </Text>
        <Text style={st.neverSub}>{'No exceptions, no workarounds, and no “just this once.”'}</Text>
        {/* The first four rules show; the others fold under GO DEEPER, all
            still one tap away (CF-01, owner 2026-11-15: "build waves 1 thru 3"). */}
        {NEVER_ITEMS.slice(0, NEVER_SHOWN).map((t) => (
          <NeverRow key={t} text={t} />
        ))}
        <GoDeeper hint={`${NEVER_ITEMS.length - NEVER_SHOWN} more rules on this list`}>
          {NEVER_ITEMS.slice(NEVER_SHOWN).map((t) => (
            <NeverRow key={t} text={t} />
          ))}
        </GoDeeper>
      </View>

      {/* ── (d) qualified-person recognition — viewing only ────────────────── */}
      <Eyebrow text="RECOGNIZE — NEVER HANDLE" />
      <Text style={s.body}>{QP_LEAD}</Text>
      <View style={s.chipWrap}>
        {QP_CONNECTORS.map((e) => (
          <OptionChip key={e.id} label={e.chip} active={e.id === qpId} onPress={() => setQpId(e.id)} />
        ))}
      </View>
      {qpRec ? <ConnectorCard rec={qpRec} folded /> : null}

      {/* ── knowledge check (unit gate) ─────────────────────────────────────── */}
      <Eyebrow text={`KNOWLEDGE CHECK · ${L07_CHECKS.length} QUESTIONS`} />
      {L07_CHECKS.map((c, i) => (
        <CheckQuestion key={c.question} spec={c} onSolved={() => solveOne(i)} />
      ))}
      {allSolved ? <CheckDoneBanner text={L07_DONE} /> : null}

      <LessonBanner text={L07_LESSON} />
    </>
  );
}

const st = StyleSheet.create({
  inkRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  inkDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,.25)',
    marginTop: 3,
  },
  // High-visibility prohibition card — serious, never frightening: flat
  // statements, glyph + words (never color alone), no dramatization.
  neverCard: {
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: 'rgba(255,107,94,.6)',
    backgroundColor: '#170d0c',
    padding: 12,
    gap: 8,
  },
  neverTitle: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, letterSpacing: 1.6, color: '#ff8a6b' },
  neverSub: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17, color: colors.textSub },
  neverRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  neverGlyph: { fontFamily: fonts.oswaldSemiBold, fontSize: 12.5, color: '#ff8a6b', marginTop: 1 },
  neverText: { flex: 1, fontFamily: fonts.barlowMedium, fontSize: 13, lineHeight: 18.5, color: colors.textPrimary },
});
