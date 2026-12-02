/**
 * ExposureMonitorScreen — the full Listening Exposure Monitor (owner spec
 * 2026-08-12 §13/§28/§29). Current session · Today · timeline · route
 * breakdown · 7/30-day history · guidance · settings · privacy controls.
 *
 * Every value on this screen is an EDUCATIONAL ESTIMATE unless a calibrated
 * reference is set — and even then it is labeled estimated at the ear (§1.7:
 * time is tracked exactly; level is estimated, labeled, never fabricated).
 * No engagement mechanics, no rewards for exposure (§28).
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { BACK_HIT_SLOP } from '../../components/backHitSlop';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { shareText } from '../../lib/shareSheet';
import { confirmDialog, notify } from '../../lib/confirm';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BACK_GLYPH_MAX_SCALE, colors, fonts } from '../../theme/tokens';
import { splColorForDba } from '../../features/tools/levelColor';
import {
  dateKeyOf,
  DEFAULT_SETTINGS,
  deleteExposureHistory,
  deleteExposureToday,
  EXPOSURE_HONESTY_LINE,
  exportExposureHistory,
  fmtDuration,
  fmtRemaining,
  getExposureSnapshot,
  readExposureHistory,
  ROUTE_LABELS,
  STANDARD_LABELS,
  subscribeExposure,
  type RouteKey,
  updateExposureSettings,
  type DayRecord,
  type ExposureSnapshot,
  type ExposureStandard,
} from '../../features/audio/exposureMonitor';
import { markToolMount } from '../../features/tools/devTiming';
import { AccuracyNote } from '../../components/AccuracyNote';
import { readingText } from '../../theme/readingColumn';
import { safeGoBack } from '../../lib/safeGoBack';

function Row({
  label,
  value,
  strong,
  levelDba,
}: {
  label: string;
  value: string;
  strong?: boolean;
  /** Pass the dBA behind the value when this row reads a LEVEL, so the number
   *  carries the amplitude ramp (owner 2026-08-12) instead of flat amber. */
  levelDba?: number | null;
}) {
  const tint = levelDba != null ? splColorForDba(levelDba) : undefined;
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={[styles.rowValue, strong && { color: colors.amber }, tint ? { color: tint } : null]}>{value}</Text>
    </View>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <Pressable
      style={styles.row}
      onPress={() => onChange(!value)}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      aria-checked={value}
      accessibilityLabel={label}
    >
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={[styles.toggleText, value ? { color: colors.green } : { color: '#5a5b63' }]}>{value ? 'ON' : 'OFF'}</Text>
    </Pressable>
  );
}

const INTERVALS: { label: string; v: number }[] = [
  { label: '15 min', v: 15 },
  { label: '30 min', v: 30 },
  { label: '60 min', v: 60 },
  { label: 'Off', v: -1 },
];
/** Any stored value at or below 0 means no routine check-ins (exposureMonitor
 *  only reads `checkinMinutes > 0`), so a saved 0 from the old "Elevated only"
 *  chip still lights Off. Elevated advisories have their own toggle. */
const isIntervalChosen = (stored: number, v: number) => v === (stored > 0 ? stored : -1);

const STANDARDS: ExposureStandard[] = ['niosh3', 'osha5', 'conservative3'];

export function ExposureMonitorScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const [snap, setSnap] = useState<ExposureSnapshot>(getExposureSnapshot());
  const [history, setHistory] = useState<DayRecord[]>([]);
  const [range, setRange] = useState<7 | 30>(7);
  const exportingRef = useRef(false);
  /**
   * A setting change the device did not store is SAID (toddler evening
   * 2026-10-02, pass 3). updateExposureSettings has answered whether the write
   * landed since the wave-2 store move, and every row here dropped the answer:
   * "Save exposure history" turned OFF showed OFF, and the next launch quietly
   * recorded again. One notice at a time — mashing a chip raises one.
   */
  const settingNoticeRef = useRef(false);
  const changeSetting = (patch: Parameters<typeof updateExposureSettings>[0]) => {
    void updateExposureSettings(patch).then((stored) => {
      if (stored || settingNoticeRef.current) return;
      settingNoticeRef.current = true;
      notify(
        'Setting not saved',
        'This device could not store that change. It applies for now, but the previous setting may be back the next time you open the app. Try again.',
        () => {
          settingNoticeRef.current = false;
        },
      );
    });
  };

  useEffect(() => subscribeExposure(() => setSnap(getExposureSnapshot())), []);
  // Dev-only tap→mount timing (owner report 2026-09-05: a second open took 10 s+).
  useEffect(() => {
    markToolMount('ExposureMonitor', 'dosimeter');
  }, []);
  // ORDERING FENCE (night pass 3 2026-10-01): a history read started before
  // "Delete all" could resolve after it and put the deleted days back on
  // screen. Only the NEWEST request may land; Delete all bumps it first.
  const historyReq = useRef(0);
  // THREE FACES (hunt 7, 2026-10-03; D51): loading / could not be read / truly
  // empty. A failed read showed "No history yet." over the stored days.
  const [historyFace, setHistoryFace] = useState<'loading' | 'unreadable' | 'read'>('loading');
  const loadHistory = (req: number) => {
    void readExposureHistory().then(({ days, unreadable }) => {
      if (req !== historyReq.current) return;
      setHistory(days);
      setHistoryFace(unreadable ? 'unreadable' : 'read');
    });
  };
  useEffect(() => {
    const req = ++historyReq.current;
    loadHistory(req);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snap.todayActiveSec === 0]); // refresh after deletes; live today rides the snapshot

  const s = snap.settings;
  const dosePct = Math.round(snap.todayDose * 100);
  const shownHistory = useMemo(() => history.slice(0, range), [history, range]);
  // Key "today" by the store's LOCAL date (dateKeyOf), not the UTC date — a
  // UTC key hid today's sessions/route breakdown east of UTC (B-068).
  const today = history.find((d) => d.date === dateKeyOf(new Date()));
  const maxSessionSec = Math.max(60, ...(today?.sessions.map((x) => x.activeSec) ?? []));

  const confLabel = snap.confidence === 'calibrated' ? 'Calibrated reference' : 'General estimate';

  return (
    <View style={[styles.root, { paddingTop: insets.top + 10 }]}>
      <View style={styles.header}>
        <Pressable onPress={() => safeGoBack(navigation)} hitSlop={BACK_HIT_SLOP} accessibilityRole="button" accessibilityLabel="Back">
          <Text style={styles.back} maxFontSizeMultiplier={BACK_GLYPH_MAX_SCALE}>‹</Text>
        </Pressable>
        <View style={{ flexShrink: 1, flexGrow: 1 }}>
          <Text style={styles.title}>LISTENING EXPOSURE MONITOR</Text>
          <Text style={styles.subtitle}>Listening dose · exposure time · hearing conservation</Text>
        </View>
        {/* The SHARED chip, not more hand-written copy. This screen already
            carries honest wording of its own (EXPOSURE_HONESTY_LINE, the
            "General estimate" vs "Calibrated reference" rows), and it was the
            only measurement screen in the tools area without the component —
            which is exactly how one screen's wording drifts away from the
            other eight. The hand-written lines stay; they say different,
            screen-specific things. */}
        <AccuracyNote
          compact
          detail="Dose and dB SPL here are ESTIMATES from your phone’s UNCALIBRATED microphone and audio path — useful for building listening habits, NOT an occupational noise measurement. For a reading you can act or report on, use a calibrated SPL meter or a personal noise dosimeter."
        />
      </View>

      <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: 30 + insets.bottom }]}>
        <Text style={styles.honesty}>{EXPOSURE_HONESTY_LINE}</Text>

        <Section title="CURRENT SESSION">
          {snap.sessionStartMs != null ? (
            <>
              <Row label="Session duration" value={fmtDuration(snap.sessionActiveSec)} />
              <Row
                label="Current level"
                value={
                  snap.currentDb != null ? `${Math.round(snap.currentDb)} dBA ${snap.measured ? 'measured' : 'estimated'}` : 'quiet'
                }
                levelDba={snap.currentDb}
              />
              <Row
                label="Session maximum"
                value={snap.sessionMaxDb > 0 ? `${Math.round(snap.sessionMaxDb)} dBA` : '—'}
                levelDba={snap.sessionMaxDb > 0 ? snap.sessionMaxDb : null}
              />
              <Row label="Source" value={snap.routeLabel} />
              <Row label="Confidence" value={confLabel} />
            </>
          ) : (
            <Text style={styles.body}>
              No active listening session. Tracking begins automatically whenever the app produces audible sound.
            </Text>
          )}
        </Section>

        <Section title="TODAY">
          <Row label="Active listening" value={fmtDuration(snap.todayActiveSec)} strong />
          <Row label="Daily dose" value={`${dosePct}%`} strong />
          {/* Dose bar — labeled, never color-only.
              DELIBERATELY NOT the amplitude ramp (checked 2026-08-28). That
              standard governs displays of AMPLITUDE; dose is accumulated
              exposure against a legal limit, and its green/amber/red steps ARE
              the 80% warning and 100% limit thresholds. A smooth ramp would
              erase exactly the two boundaries a listener needs to act on. */}
          {/* accessible + progressbar: the label alone sat on a bare View, so
              screen readers never stopped on the bar at all (2026-09-05). */}
          {/* DOSE HAS NO CEILING (2026-09-11). The declared max of 100 was the
              wrong half of the pair, not the value: dose is an unbounded
              accumulator (exposureMonitor tick — `d.dose += dt / allow`, never
              clamped) and EXCEEDING 100% is the whole finding this tool exists
              to report. The visible row above already reads e.g. "340%", and
              fmtRemaining() switches to "Recommended dose reached" past 1.0. So
              a screen reader was announcing a real 340 against a declared
              ceiling of 100. The spoken percentage now rides the VALUE TEXT
              (accessibilityValue.text on the phone, aria-valuetext on web —
              house pattern from src/screens/lab/amp/kit.tsx and
              src/screens/tools/CenterLockTuner.tsx); the numeric bounds exist
              only to keep role=progressbar determinate in the DOM, so the max
              tracks the value rather than capping it. Only the bar's WIDTH
              clamps at 100% — that is the visual design, unchanged. */}
          <View
            style={styles.doseTrack}
            accessible
            accessibilityRole="progressbar"
            // The number belongs to the VALUE, not the label: carrying it in
            // both made the percentage announce twice once value text was added.
            accessibilityLabel="Daily dose"
            accessibilityValue={{ text: `${dosePct} percent` }}
            // RNW 0.21 drops the accessibilityValue object — without these the
            // dose progressbar announced with no percentage on web.
            aria-valuemin={0}
            aria-valuemax={Math.max(100, dosePct)}
            aria-valuenow={dosePct}
            aria-valuetext={`${dosePct} percent`}
          >
            <View
              style={[
                styles.doseFill,
                {
                  width: `${Math.min(100, dosePct)}%`,
                  backgroundColor: dosePct >= 100 ? '#ff2a2a' : dosePct >= 80 ? colors.amber : colors.green,
                },
              ]}
            />
          </View>
          <Row
            label="Average level (energy)"
            value={snap.todayAvgDb != null ? `${Math.round(snap.todayAvgDb)} dBA est.` : 'no data yet'}
            levelDba={snap.todayAvgDb}
          />
          <Row
            label="Highest level"
            value={snap.todayMaxDb > 0 ? `${Math.round(snap.todayMaxDb)} dBA est.` : '—'}
            levelDba={snap.todayMaxDb > 0 ? snap.todayMaxDb : null}
          />
          <Row label="Check-ins today" value={String(snap.checkinsToday)} />
          <Row label="Time remaining" value={fmtRemaining(snap.remainingSec, snap.confidence, snap.todayDose, snap.belowStandardRange)} />
          {snap.hadGap ? (
            <Text style={styles.note}>
              The microphone stream dropped samples during this session, so measured time may be undercounted — treat
              this dose as a minimum (the real dose may be higher) and restart monitoring for an uninterrupted reading.
            </Text>
          ) : null}
          {/* Today's saved dose could not be read (exposureMonitor
              `doseUnreadable`, 2026-10-02): the figure above counts only what
              this run has heard. Inline, never a popup (Low-Light rule). */}
          {snap.doseUnreadable ? (
            <Text style={styles.note}>
              Earlier listening from today could not be read on this device, so the dose shown may be lower than it
              really is.
            </Text>
          ) : null}
          <Text style={styles.note}>
            Quiet breaks reduce continuous strain, but today’s accumulated dose remains accumulated — it resets at
            midnight, not after a pause.
          </Text>
        </Section>

        {today && today.sessions.length > 0 ? (
          <Section title="TODAY’S SESSIONS">
            {today.sessions.slice(-8).map((sess, i) => {
              const t = new Date(sess.startMs);
              const hh = `${t.getHours()}:${String(t.getMinutes()).padStart(2, '0')}`;
              return (
                <View key={i} style={{ gap: 2 }}>
                  <View style={styles.row}>
                    <Text style={styles.rowLabel}>{`${hh} · ${sess.route}`}</Text>
                    <Text style={styles.rowValue}>{`${fmtDuration(sess.activeSec)} · max ${Math.round(sess.maxDb)} dBA est.`}</Text>
                  </View>
                  <View style={styles.sessTrack}>
                    <View style={[styles.sessFill, { width: `${Math.min(100, (sess.activeSec / maxSessionSec) * 100)}%` }]} />
                  </View>
                </View>
              );
            })}
            <Row label="Longest continuous session" value={fmtDuration(today.longestSessionSec)} />
          </Section>
        ) : null}

        <Section title="EXPOSURE BY SOURCE — TODAY">
          {today ? (
            (Object.entries(today.routeSec) as [RouteKey, number][])
              .filter(([, sec]) => sec > 0)
              .map(([r, sec]) => <Row key={r} label={ROUTE_LABELS[r] ?? r} value={fmtDuration(sec)} />)
          ) : (
            <Text style={styles.body}>No exposure recorded yet today.</Text>
          )}
          <Text style={styles.note}>
            The monitor tracks BOTH what the app plays and what the microphone measures while you monitor a room or
            venue — using the SPL meter at a concert IS tracked. What the app plays includes tones and lab clips (Ear
            Training, Drum, Mixing, Mastering, Tuning and the other lab clips). A clip counts only while it is actually
            playing — never while it is stopped, paused, muted or failed to load. Its level is estimated from the clip
            itself (measured from its sound where possible; otherwise the app assumes it is loud, to be safe) and from
            your usual-volume reference below; the app does not read your phone’s volume setting. Room and venue levels
            are measured (approximate) when the SPL meter is field-calibrated, otherwise estimated. Bluetooth and
            external outputs are never assumed to be headphones.
          </Text>
        </Section>

        <Section title="HISTORY">
          <View style={styles.chipRow}>
            {([7, 30] as const).map((r) => (
              <Pressable
                key={r}
                onPress={() => setRange(r)}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityState={{ selected: range === r }}
                aria-pressed={range === r}
                style={[styles.chip, range === r && styles.chipActive]}
              >
                <Text style={[styles.chipText, range === r && { color: colors.amber }]}>{`${r} days`}</Text>
              </Pressable>
            ))}
          </View>
          {historyFace === 'unreadable' ? (
            <Text style={styles.note}>
              Earlier days could not be read on this device just now — nothing has been deleted. Leave this screen and
              come back to try again.
            </Text>
          ) : null}
          {shownHistory.length === 0 ? (
            historyFace === 'loading' ? (
              <Text style={styles.body}>Loading history…</Text>
            ) : historyFace === 'unreadable' ? null : (
              <Text style={styles.body}>No history yet.</Text>
            )
          ) : (
            shownHistory.map((d) => (
              <Row
                key={d.date}
                label={d.date}
                value={`${fmtDuration(d.activeSec)} · dose ${Math.round(d.dose * 100)}% · max ${d.maxDb > 0 ? `${Math.round(d.maxDb)} dBA` : '—'}`}
              />
            ))
          )}
        </Section>

        <Section title="GUIDANCE">
          <Text style={styles.body}>
            Duration matters as much as level: exposure accumulates. Under the 3 dB exchange standards a 3 dB
            increase roughly HALVES the listening time the standard allows, and 3 dB less roughly doubles it; under the
            5 dB standard of US workplace law (OSHA) it takes 5 dB to do the same. The standard you pick below sets how
            your dose counts from then on.
          </Text>
          <Text style={styles.body}>
            Estimates vary between headphones — sensitivity, fit and seal change the level at your ear for the same
            volume setting. Setting your reference point in Measurement below improves the estimate.
          </Text>
          <Text style={styles.body}>
            Occasional audience exposure and repeated occupational exposure are different problems: crew accumulate dose
            every working day. Quiet recovery periods between sessions are genuinely useful.
          </Text>
        </Section>

        <Section title="SETTINGS · TRACKING & CHECK-INS">
          <Toggle label="Listening Exposure Monitor" value={s.enabled} onChange={(v) => changeSetting({ enabled: v })} />
          <Text style={styles.rowLabel}>Routine check-in interval (active minutes)</Text>
          <View style={styles.chipRow}>
            {INTERVALS.map((iv) => {
              const chosen = isIntervalChosen(s.checkinMinutes, iv.v);
              return (
                <Pressable
                  key={iv.label}
                  onPress={() => changeSetting({ checkinMinutes: iv.v })}
                  hitSlop={10}
                  accessibilityRole="button"
                  accessibilityState={{ selected: chosen }}
                  aria-pressed={chosen}
                  style={[styles.chip, chosen && styles.chipActive]}
                >
                  <Text style={[styles.chipText, chosen && { color: colors.amber }]}>{iv.label}</Text>
                </Pressable>
              );
            })}
          </View>
          <Toggle
            label="Critical dose warnings (separate from routine)"
            value={s.criticalWarnings}
            onChange={(v) => changeSetting({ criticalWarnings: v })}
          />
          <Toggle label="Elevated-level advisories" value={s.advisoryWarnings} onChange={(v) => changeSetting({ advisoryWarnings: v })} />
          <Toggle label="Gentle haptic on check-in" value={s.haptics} onChange={(v) => changeSetting({ haptics: v })} />
        </Section>

        <Section title="SETTINGS · MEASUREMENT">
          <Text style={styles.rowLabel}>Exposure standard</Text>
          {STANDARDS.map((st) => (
            <Pressable
              key={st}
              style={styles.row}
              onPress={() => changeSetting({ standard: st })}
              accessibilityRole="radio"
              // A radio announces "checked", not "selected" (2026-09-05) — the
              // selected state was silently dropped by screen readers.
              accessibilityState={{ checked: s.standard === st }}
              aria-checked={s.standard === st}
            >
              <Text style={[styles.rowLabel, s.standard === st && { color: colors.amber }]}>
                {s.standard === st ? '●' : '○'} {STANDARD_LABELS[st]}
              </Text>
            </Pressable>
          ))}
          <Text style={styles.note}>
            A new standard counts from the moment you pick it. Today’s dose so far stays as counted; Time remaining
            updates right away.
          </Text>
          <Text style={[styles.rowLabel, { marginTop: 8 }]}>
            {`Reference point: 0 dBFS at your usual volume ≈ ${s.refSplAt0Dbfs} dB SPL`}
          </Text>
          <View style={styles.chipRow}>
            {[-3, -1, +1, +3].map((d) => (
              <Pressable
                key={d}
                onPress={() =>
                  changeSetting({
                    refSplAt0Dbfs: Math.max(70, Math.min(115, s.refSplAt0Dbfs + d)),
                    refCalibrated: true,
                  })
                }
                hitSlop={10}
                accessibilityRole="button"
                // "+3 dB" alone named no object to adjust (2026-09-05).
                accessibilityLabel={`Adjust reference ${d > 0 ? 'up' : 'down'} ${Math.abs(d)} dB`}
                style={styles.chip}
              >
                <Text style={styles.chipText}>{d > 0 ? `+${d}` : d} dB</Text>
              </Pressable>
            ))}
            <Pressable
              onPress={() => changeSetting({ refSplAt0Dbfs: DEFAULT_SETTINGS.refSplAt0Dbfs, refCalibrated: false })}
              hitSlop={10}
              accessibilityRole="button"
              style={styles.chip}
            >
              <Text style={styles.chipText}>Reset</Text>
            </Pressable>
          </View>
          <Text style={styles.note}>
            To set the reference: play steady pink noise through your MONITORS at a level a trusted SPL meter reads at
            the listening position, and adjust until the two agree — the app also uses that offset for headphones,
            but only as a rough start. For headphones there is no way to verify it at your ear without a measurement coupler
            (a test fixture that stands in for an ear), so treat headphone figures as the rougher of the two. The reference
            is limited to 70–115 dB. Even the same headphone model varies — fit, seal and device gain differ unit to unit.
          </Text>
          <Row label="Current confidence" value={confLabel} />
        </Section>

        <Section title="PRIVACY">
          <Text style={styles.body}>
            Exposure history is personal usage data, stored only on this device. It is never shared with anyone or
            shown on any profile.
          </Text>
          <Toggle label="Save exposure history" value={s.saveHistory} onChange={(v) => changeSetting({ saveHistory: v })} />
          <View style={styles.chipRow}>
            <Pressable
              style={styles.chip}
              hitSlop={10}
              accessibilityRole="button"
              onPress={() => {
                // One export at a time (toddler pass 3 2026-09-30): a double tap
                // opened a second share over the first, which the OS refuses —
                // and that refusal raised "Export didn't complete" over a share
                // sheet that was working.
                if (exportingRef.current) return;
                exportingRef.current = true;
                // Share.share rejects on web ("Share is not supported") and can
                // reject on device (no share target) — never leave it unhandled
                // and silent (B-069).
                void exportExposureHistory()
                  .then((json) => shareText({ message: json }))
                  .catch(() =>
                    // The catch covers the read as well as the share, so it
                    // must not name a device capability as the cause — and it
                    // must say the history itself is intact.
                    notify(
                      'Export didn’t complete',
                      'Your exposure history could not be shared from this device. Nothing was deleted — it is all still on the Exposure screen.',
                    ),
                  )
                  .finally(() => {
                    exportingRef.current = false;
                  });
              }}
            >
              <Text style={styles.chipText}>Export history</Text>
            </Pressable>
            <Pressable
              style={styles.chip}
              hitSlop={10}
              accessibilityRole="button"
              onPress={() =>
                // Alert.alert is a no-op on RN-web (QA night 2026-09-01).
                confirmDialog(
                  'Delete today’s exposure?',
                  'Today’s tracked time and dose will be cleared.',
                  'Delete',
                  () =>
                    void deleteExposureToday().then((deleted) => {
                      // Said, never shown as gone (toddler evening 2026-10-02, pass 2).
                      if (!deleted) {
                        notify(
                          'Today not deleted',
                          'This device could not remove today’s stored exposure, so it is still saved. Try Delete today again.',
                        );
                      }
                    }),
                  { destructive: true },
                )
              }
            >
              <Text style={styles.chipText}>Delete today</Text>
            </Pressable>
            <Pressable
              style={styles.chip}
              hitSlop={10}
              accessibilityRole="button"
              onPress={() =>
                confirmDialog(
                  'Delete all exposure history?',
                  'Every stored day will be removed. This cannot be undone.',
                  'Delete all',
                  () => {
                    const req = ++historyReq.current; // drops any read already in flight
                    void deleteExposureHistory().then((deleted) => {
                      if (deleted) {
                        if (req === historyReq.current) setHistory([]);
                        if (req === historyReq.current) setHistoryFace('read'); // nothing left to be unreadable
                        return;
                      }
                      // Said, never shown as gone (toddler evening
                      // 2026-10-02): re-read what is really still stored.
                      loadHistory(req);
                      notify(
                        'History not deleted',
                        'This device could not remove the stored exposure history, so some or all of it is still saved. Try Delete all again.',
                      );
                    });
                  },
                  { destructive: true },
                )
              }
            >
              <Text style={styles.chipText}>Delete all</Text>
            </Pressable>
          </View>
        </Section>

        <Text style={styles.honesty}>{EXPOSURE_HONESTY_LINE}</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.screenBg },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingBottom: 8 },
  back: { fontFamily: fonts.oswaldSemiBold, fontSize: 30, color: colors.textSub, marginTop: -4, paddingRight: 2 },
  title: { fontFamily: fonts.oswaldSemiBold, fontSize: 15.5, letterSpacing: 1, color: colors.textPrimary },
  subtitle: { fontFamily: fonts.barlowRegular, fontSize: 12, color: colors.textSub, marginTop: 1 },
  scroll: { padding: 16, paddingBottom: 30, gap: 12 },
  honesty: {
    fontFamily: fonts.oswaldSemiBold,
    fontSize: 9.5,
    letterSpacing: 0.8,
    color: '#8a8b93',
    textAlign: 'center',
    lineHeight: 14,
  },
  section: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#232329',
    backgroundColor: '#101014',
    padding: 12,
    gap: 7,
  },
  sectionTitle: { fontFamily: fonts.oswaldSemiBold, fontSize: 11.5, letterSpacing: 1.5, color: colors.amberLabel },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  rowLabel: { fontFamily: fonts.barlowRegular, fontSize: 13.5, color: colors.textSecondary, flexShrink: 1 },
  rowValue: { fontFamily: fonts.oswaldSemiBold, fontSize: 12.5, letterSpacing: 0.4, color: colors.textPrimary },
  toggleText: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1 },
  body: { fontFamily: fonts.barlowRegular, fontSize: 13.5, lineHeight: 19, color: colors.textSecondary, ...readingText },
  note: { fontFamily: fonts.barlowItalic, fontSize: 12, lineHeight: 16.5, color: colors.textSub },
  doseTrack: { height: 10, borderRadius: 5, backgroundColor: '#1b1c20', overflow: 'hidden' },
  doseFill: { height: '100%', borderRadius: 5 },
  sessTrack: { height: 5, borderRadius: 2.5, backgroundColor: '#1b1c20', overflow: 'hidden' },
  sessFill: { height: '100%', borderRadius: 2.5, backgroundColor: colors.blue },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  chip: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#26262c',
    backgroundColor: '#131316',
    paddingVertical: 7,
    paddingHorizontal: 10,
    // 7pt padding on 11pt text left the chip ~27pt tall; minHeight + the
    // per-chip hitSlop bring it to a reachable target (2026-09-05).
    minHeight: 36,
    justifyContent: 'center',
  },
  chipActive: { borderColor: 'rgba(255,198,77,.65)', backgroundColor: '#1a1409' },
  chipText: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 0.7, color: colors.textSecondary },
});
