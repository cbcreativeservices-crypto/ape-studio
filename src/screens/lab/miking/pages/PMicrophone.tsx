/**
 * Page 2 — CHOOSE THE MICROPHONE (blueprint §7 row 2; lesson L14-L18).
 *
 * TRY BEFORE TELL (review M1): the activity comes first.
 * COMPARE (rack): a prediction ("where will a supercardioid pick up least?"),
 * then the chosen type's art + its simplified lobe and a test source at SOURCE
 * ANGLE. The NULL cell stays "?" until the learner has predicted and swept the
 * source round the back. PICKUP never prints a number inside a null:
 * "deep null" (review M3 / M8); the badge says once that the pattern is a
 * simplified picture (owner ruling 2026-10-04: no "ideal" tag per readout).
 * LEARN (read): the mic types BY PROPERTY in three plain lines each — power,
 * mount, pattern — with power and size behind SPEC DETAILS (review M3), the
 * max-SPL caveat and the phantom procedure (review C1, m10).
 * CHECK (read): four scenarios, one of them a power choice.
 */
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { colors, fonts } from '../../../../theme/tokens';
import type { DockParam } from '../../rack/rackTypes';
import type { MicPattern, MicType } from '../engine/model/types.ts';
import { PolarCompare } from '../engine/scene/PolarCompare';
import { isDishType } from '../engine/scene/MicCloseUp';
import { PageSteps, type MikingStep } from '../engine/steps';
import { Body, Card, Landing, Note, Point, PredictCard, ScenarioList } from '../engine/kit';
import { gainDb, isModelled, nullAngles, PATTERN_BLURBS, PATTERN_LABELS } from '../engine/physics/polar.ts';
import { fmtDb, fmtIdealPickup, isDeepNull } from '../engine/model/units.ts';
import { MIC_TYPES, micType } from '../data/micTypes';
import type { PageProps } from './pageTypes';
import { copyOf, DRUM_WORDS, type FamilyWords } from '../engine/model/copy.ts';

/**
 * The POWER readout word and the card's plain power line, read from the type's
 * own `power` field — never from the transducer alone (2026-10-31: a
 * battery sound level meter and measurement capsules on their own supply were
 * shown as PHANTOM). PHANTOM only when phantom is the one way it is powered.
 */
export function powerOf(m: MicType): { word: 'PHANTOM' | 'NONE' | 'BATTERY' | 'OWN SUPPLY' | 'VARIES'; line: string } {
  const p = m.power.trim();
  if (/^none\b/i.test(p)) return { word: 'NONE', line: 'Power: none needed' };
  const alternative = /(,|—|\()\s*or\b|\bor (the maker|its own|power|a wireless)/i.test(p);
  if (/^phantom power\b/i.test(p) && !alternative) return { word: 'PHANTOM', line: 'Power: needs phantom power from the mixer' };
  if (/^its own batter/i.test(p)) return { word: 'BATTERY', line: `Power: ${p}` };
  if (/^its own approved supply/i.test(p)) return { word: 'OWN SUPPLY', line: `Power: ${p}` };
  return { word: 'VARIES', line: `Power: ${p}` };
}

/**
 * The PATTERN word for a readout. A dish is drawn, so NOT DRAWN would be false;
 * its pickup narrows as the pitch rises and no lobe is modelled, so it names
 * no pattern either.
 */
export function patternReadout(m: Pick<MicType, 'id' | 'art'>, p: MicPattern): string {
  if (isModelled(p)) return p.toUpperCase().replace('FIGURE8', 'FIGURE-8');
  return isDishType(m) ? 'BY PITCH' : 'NOT DRAWN';
}

/** Three plain lines per mic type: what the choice needs (review M3). The
 *  pattern line names `pattern` when one is chosen (a mic with several
 *  patterns, on the page's PATTERN pick: round 2, audit Appendix E row 10,
 *  owner 2026-11-25), else the type's first pattern, as before. */
export function plainLines(m: MicType, words: Pick<FamilyWords, 'mountStand' | 'mountClip' | 'mount'> = DRUM_WORDS, pattern?: MicPattern): { power: string; mount: string; pattern: string } {
  const p = pattern ?? m.patterns[0].id;
  // A card for the TYPE (no pattern picked) of a switchable mic names every
  // pattern it has, not only its first (round 2 checker, owner 2026-11-25).
  const switchable = pattern === undefined && m.patterns.length > 1 ? ` (switchable: ${m.patterns.map((q) => q.label.replace(/\s*\(.*\)$/, '')).join(', ')})` : '';
  return {
    power: powerOf(m).line,
    mount:
      words.mount?.[m.mount] ??
      (m.mount === 'boom'
        ? 'Mount: an overhead boom stand, counterweighted, its boom clear of the cymbals and the player'
        : m.address === 'side'
          ? 'Mount: a floor stand — aim the FACE of the body at the source, not its end'
          : m.mount === 'surface'
            ? 'Mount: sits on a surface (a table, a prop, a cushion), held steady'
            : m.mount === 'clip'
              ? words.mountClip
              : words.mountStand),
    pattern:
      (p === 'cardioid'
        ? 'Pattern: cardioid — rejects the most from directly behind'
        : p === 'supercardioid'
          ? 'Pattern: supercardioid — rejects most off to each side of the rear'
          : p === 'hypercardioid'
            ? 'Pattern: hypercardioid — rejects most off to each side of the rear, with a larger rear lobe'
            : p === 'figure8'
              ? 'Pattern: figure-8 — hears front and back equally, rejects at the sides'
              : p === 'halfCardioid'
                ? 'Pattern: half-cardioid — picks up only what is above the surface it sits on'
                : p === 'omni'
                  ? 'Pattern: omni — hears every side about equally'
                  : isDishType(m)
                    ? 'Pattern: none fixed — the dish’s pickup narrows as the frequency rises'
                    : 'Pattern: open cardioid — not drawn here') + switchable,
  };
}

function sizeLine(m: MicType): string {
  // A size no maker sheet confirmed (a drawing default) is never printed as a spec.
  if (m.body.length.placeholder || m.body.radius.placeholder) return 'Drawn size: only approximate for this type of mic';
  // A typical product size for the type, in both units (not rounded to the
  // readouts' 5 mm; the products it comes from are the internal record).
  const cm = (mm: number) => `${(mm / 10).toFixed(1)}`;
  const inch = (mm: number) => `${(mm / 25.4).toFixed(1)}`;
  const d = m.body.radius.mm * 2;
  const l = m.body.length.mm;
  const w = m.body.width?.mm;
  return `Drawn size: ${cm(d)} × ${cm(l)}${w ? ` × ${cm(w)}` : ''} cm (${inch(d)} × ${inch(l)}${w ? ` × ${inch(w)}` : ''} in), a typical size for this type`;
}

export function PMicrophone({ lesson, answers, onAnswered }: PageProps) {
  const [typeId, setTypeId] = useState(lesson.micTypeIds[0]);
  const t = micType(typeId);
  const [pattern, setPattern] = useState<MicPattern>(t.patterns[0].id);
  const [angle, setAngle] = useState(0);
  const [maxAngle, setMaxAngle] = useState(0);
  const [predicted, setPredicted] = useState<string | null>(null);
  const [open, setOpen] = useState<ReadonlySet<string>>(() => new Set());
  const pat: MicPattern = t.patterns.some((p) => p.id === pattern) ? pattern : t.patterns[0].id;
  const patLabel = t.patterns.find((p) => p.id === pat)?.label ?? PATTERN_LABELS[pat];
  const db = isModelled(pat) ? gainDb(pat, angle) : null;
  const pickup = db == null ? (isDishType(t) ? 'changes with frequency' : 'not drawn') : fmtIdealPickup(db);
  const nulls = isModelled(pat) ? nullAngles(pat) : [];
  const nearNullNow = nulls.some((n) => Math.abs(angle - n) <= 15);
  // The NULL cell is the answer to the prediction: shown once the learner
  // has predicted AND swept round the back.
  const tried = predicted != null && maxAngle >= 100;
  const pred = lesson.predictions.microphone;

  const params: DockParam[] = useMemo(
    () => [
      {
        kind: 'fader',
        id: 'angle',
        label: 'SOURCE ANGLE',
        value: angle / 180,
        onChange: (v) => {
          const a = Math.round(v * 180);
          setAngle(a);
          setMaxAngle((m) => Math.max(m, a));
        },
        format: () => `${angle}° off axis · ${pickup}`,
        formatShort: () => `${angle}°`,
        home: 0,
      },
      {
        kind: 'options',
        id: 'type',
        label: 'TYPE',
        valueLabel: t.short,
        selectedId: typeId,
        onSelect: (id) => {
          setTypeId(id);
          setPattern(micType(id).patterns[0].id);
        },
        sticky: true,
        options: lesson.micTypeIds.map((id) => ({ id, label: MIC_TYPES[id].label, blurb: MIC_TYPES[id].blurb })),
      },
      {
        kind: 'options',
        id: 'pattern',
        label: 'PATTERN',
        valueLabel: (isModelled(pat) ? pat : patternReadout(t, pat)).toUpperCase().replace('FIGURE8', 'FIGURE-8'),
        selectedId: pat,
        onSelect: (id) => setPattern(id as MicPattern),
        sticky: true,
        options: t.patterns.map((p) => ({ id: p.id, label: p.label, blurb: PATTERN_BLURBS[p.id] })),
      },
    ],
    [angle, pickup, t, typeId, pat, lesson.micTypeIds],
  );

  const deep = db != null && isDeepNull(db);
  const steps: MikingStep[] = [
    {
      key: 'compare',
      title: 'Patterns',
      kind: 'COMPARE',
      layout: 'rack',
      rack: {
        render: (w, h) => <PolarCompare w={w} h={h} typeId={typeId} pattern={pat} angle={angle} label={`${t.label}. Pattern: ${patLabel}. Test source ${angle} degrees off the front axis: ${pickup}.`} />,
        badge: 'A simplified pattern, the same at every frequency · a real mic’s pattern changes with frequency',
        bezel: [
          { k: 'PATTERN', v: patternReadout(t, pat), flex: 1.3 },
          { k: 'AT ANGLE', v: `${angle}°` },
          db == null ? { k: 'PICKUP', v: patternReadout(t, pat), flex: 1.2 } : deep ? { k: 'PICKUP', v: 'DEEP NULL', flex: 1.2 } : { k: 'PICKUP', v: fmtDb(db), flex: 1.2 },
          { k: 'NULL', v: !nulls.length ? 'NONE' : tried ? `${nulls[0].toFixed(0)}°` : '?' },
        ],
        params,
        initialParam: 'angle',
      },
      well: (
        <>
          {pred ? <PredictCard p={pred} value={predicted} onPick={setPredicted} /> : null}
          <Landing looking={`${t.label} · ${patLabel}`} prompt="Move SOURCE ANGLE around the back. At what angle does the pickup drop the most?" />
          {deep || nearNullNow ? <Note>On this simplified pattern a null looks infinitely deep. Real microphones reject far less there, and often least at low frequencies — use the null to help you aim the mic, but do not expect silence.</Note> : null}
          {tried ? (
            pat === 'supercardioid' ? (
              <Note>{`What you just saw: a supercardioid rejects most at ≈ 125° — toward the rear but OFF the axis — with a small rear lobe, opposite in polarity, directly behind (${fmtDb(gainDb('supercardioid', 180))}). Real supercardioid mics put their deepest rejection somewhere around 120°–126°, and a real pattern changes with frequency.`}</Note>
            ) : pat === 'cardioid' ? (
              <Note>What you just saw: a cardioid rejects the most sound from directly behind it (180°).</Note>
            ) : !isModelled(pat) ? null : (
              <Note>{nulls.length ? `What you just saw: this ${pat === 'figure8' ? 'figure-8' : pat} rejects most at ≈ ${Math.round(nulls[0])}°.` : 'What you just saw: an omni hears every direction about equally, so there is no angle where it rejects most.'}</Note>
            )
          ) : null}
          {!isModelled(pat) ? (
            <Note>{t.mount === 'surface' ? 'A boundary plate hears only the space above its surface; this one is a half-cardioid, so turn its front toward the sound source and keep the source within about 60° up from the surface. The plate’s pickup is not the pattern of a mic in open air, so no lobe is drawn.' : isDishType(t) ? 'A dish’s pickup narrows as the frequency rises, so it has no single shape and no lobe is drawn.' : 'An “open cardioid” has no simple shape to draw, so no lobe is drawn. The textbook patterns are offered for comparison.'}</Note>
          ) : null}
        </>
      ),
    },
    {
      key: 'learn',
      title: 'By property, not brand',
      kind: 'LEARN',
      layout: 'read',
      body: (
        <>
          <Body>No brand is required. Choose a mic by what the job needs: its pattern, the power it takes, its size and how it mounts, and the loudest level it is rated for (its max SPL). Try not to assume that every dynamic mic is less detailed, that every condenser has a flat response, or that a larger diaphragm means better bass. Test ideas like these with your ears.</Body>
          {lesson.micTypeIds.map((id) => {
            const m = MIC_TYPES[id];
            const pl = plainLines(m, copyOf(lesson).words);
            const isOpen = open.has(id);
            return (
              <Card key={id}>
                <Point title={m.label.toUpperCase()}>{m.blurb}</Point>
                <Text style={styles.line}>{pl.power}</Text>
                <Text style={styles.line}>{pl.mount}</Text>
                <Text style={styles.line}>{pl.pattern}</Text>
                <Pressable
                  onPress={() => setOpen((prev) => {
                    const n = new Set(prev);
                    if (n.has(id)) n.delete(id);
                    else n.add(id);
                    return n;
                  })}
                  style={styles.toggle}
                  accessibilityRole="button"
                  accessibilityState={{ expanded: isOpen }}
                  accessibilityLabel={`Spec details for ${m.label}`}
                >
                  <Text style={styles.toggleText}>{isOpen ? 'SPEC DETAILS ▴' : 'SPEC DETAILS ▾'}</Text>
                </Pressable>
                {isOpen ? (
                  <Body>{`Power: ${m.power}. ${sizeLine(m)}.`}</Body>
                ) : null}
              </Card>
            );
          })}
          <Note tone="warn">Max SPL figures are distortion limits for the MIC, each measured under its maker’s own test conditions, so they do not compare one-to-one. None of them is a safe listening level: for people, NIOSH advises no more than 85 dBA averaged over 8 hours, halving the time for every 3 dB more, and the US legal limit (OSHA) is 90 dBA for 8 hours, halving the time for every 5 dB above that. Both are measured where people listen.</Note>
          <Note>Before you connect or disconnect a mic, or switch phantom power on or off: mute the outputs, lower the monitoring, turn the channel gain down, and follow the manual for your own equipment. Check that the mute really covers every output in your setup, and avoid plugging or unplugging a mic cable while phantom power is on.</Note>
        </>
      ),
    },
    {
      key: 'check',
      title: 'Check',
      kind: 'CHECK',
      layout: 'read',
      body: <ScenarioList items={lesson.scenarios.filter((s) => s.page === 'microphone')} answers={answers} onAnswered={onAnswered} />,
    },
  ];
  return <PageSteps steps={steps} />;
}

const styles = StyleSheet.create({
  line: { color: colors.textPrimary, fontFamily: fonts.barlowMedium, fontSize: 13.5, lineHeight: 19 },
  toggle: { minHeight: 40, justifyContent: 'center', alignSelf: 'flex-start' },
  toggleText: { color: colors.cyanBright, fontFamily: fonts.oswaldMedium, fontSize: 12, letterSpacing: 1.2 },
});
