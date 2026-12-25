/**
 * LAB 5 ENSEMBLE PAGES — the journey (docs/labs/miking/LESSON_JOURNEY.md) for
 * an ensemble, on the shared stage (EnsembleStage) and the array tool:
 *
 *   MEET IT          START (the journey and the two paths) → WHAT IT IS (the
 *                    ensemble on its stage) → THE SECTIONS (tap a section:
 *                    what it is, where it sits as the conductor faces it) →
 *                    WHERE THE SOUND LEAVES (each family's radiation, and why
 *                    the front desks arrive louder at a main pair) → checks
 *   STARTING SETUPS  real arrays and supports drawn on the stage, one at a
 *                    time: the stand, the bar, the capsules, the aim, the
 *                    height and distance as dimensions, the array's exact
 *                    shape in a corner → what else the mics hear → before any
 *                    mic (the checks)
 *   PLACEMENT STUDIO the worked example (a main array read piece by piece) →
 *                    START from a setup, move the ARRAY (height, distance,
 *                    across; its spacing or angle where the method allows),
 *                    rest it in two suggested starting points → how they
 *                    work → checks
 *   microphones, studio or live, two mics, troubleshoot, practice: the
 *   shared pages (shared/hand/handPages) in the lesson's words.
 *
 * A lesson supplies its stage and setups as DATA (`EnsembleData`, below, on
 * the lesson object: walked by the learner-text test) and its words for the
 * shared pages (`HandSpec`). Groups 2, 4 and 5 build on the same pieces: a
 * new seating preset (seating.ts), its setups and zones, the same pages.
 *
 * Suggested starting points in plain words; no sources or badges on screen;
 * FULLY SILENT; nothing moves by itself.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../../../../../../theme/tokens';
import type { BezelItem, DockParam } from '../../../../rack/rackTypes';
import { faderUnlessFew, tapsWhenFew } from '../../../engine/rack/fewStops.ts';
import { ExpandableFigure } from '../../../../kit/ExpandableFigure';
import type { Lesson, SourcePageId, Vec3 } from '../../../engine/model/types.ts';
import { PageSteps, type MikingStep } from '../../../engine/steps';
import { Body, Card, Landing, Note, NowLine, Point, PredictCard, ScenarioList } from '../../../engine/kit';
import type { PageProps } from '../../../pages/pageTypes';
import { aroundItems } from '../../../pages/PSetups';
import { factsStep, startStep } from '../journeyPages';
import { makeHandPages, type HandSpec } from '../hand/handPages';
import { dist, fmtM, fmtStage, sideWords, v3, type StageView } from './frameS.ts';
import { arrayClear, edges, nearFar, seatingOf, seatsOf, soundPoint, type Seating } from './seating.ts';
import { ARRAYS, arrayCapsules, dtLR, frontBackDb, insideRecordingAngle, type ArrayParams, type ArrayPlacement, type ArrayPresetId } from './stereoArray.ts';
import { EnsembleStage, type StageRig, type StageRing, type StageSingle, type StageSpill, type StageZone } from './EnsembleStage';
import { acrossKey, acrossWords, axesFor, axisForView, blockedWords, settleHeight, sideViewer, stageWho, variantShort, viewForAxis, type Axis } from './ensembleModel.ts';
import { MIC_TYPES } from '../../../data/micTypes.ts';
import { nomDb, worstSpill, worstThreeToOne, type Spill } from './stagePlot.ts';
import type { ArrayMount, EnsembleData, EnsembleLesson, EnsembleSetup } from './ensembleData.ts';
import { zoneActivityLine } from '../../../engine/progress/zoneActivity.ts';

/* ═══════════════════ the lesson's DATA (ensembleData.ts) ═══════════════════ */
export type { EnsembleData, EnsembleLesson, EnsembleSetup, PlaceZone } from './ensembleData.ts';
export const ensembleOf = (l: Lesson): EnsembleData => (l as EnsembleLesson).ensemble;
export const seatingFor = (l: Lesson, variant: string): Seating => seatingOf(ensembleOf(l).seatings[variant] ?? Object.values(ensembleOf(l).seatings)[0]);
export const setupsFor = (l: Lesson, variant: string): EnsembleSetup[] => ensembleOf(l).setups.filter((s) => !s.variants || s.variants.includes(variant));

/** A setup as the stage draws it (group 4: a single with a `typeId` is drawn
 *  as that mic — a vocal dynamic, an instrument dynamic — not the pencil). */
export function stageOf(s: EnsembleSetup): { rigs: StageRig[]; singles: StageSingle[] } {
  return {
    rigs: [...(s.rig ? [{ key: `${s.id}:rig`, ...s.rig }] : []), ...(s.extraRigs ?? []).map((r, i) => ({ key: `${s.id}:rig${i + 2}`, ...r }))],
    singles: (s.singles ?? []).map((m) => {
      const t = m.typeId ? MIC_TYPES[m.typeId] : undefined;
      const look = t && t.address === 'end' ? { art: t.art as StageSingle['art'], len: t.body.length.mm, r: t.body.radius.mm } : {};
      // group 5's explicit drawing (art, len, cross, a stand foot) wins over a type's look.
      const own = m.art ? { art: m.art, len: m.len, cross: m.cross, r: undefined } : {};
      return { key: `${s.id}:${m.key}`, p: m.p, dir: m.aim, pattern: m.pattern, label: m.label, ...look, ...own, foot: m.foot, dimTo: m.dimTo, aimLen: m.aimLen, boomDir: m.boomDir };
    }),
  };
}

/* ── group 4: the STAGE-PLOT readouts (stagePlot.ts; every number derived) ── */
/** The sources a stage plot's spill is measured against: every section with
 *  an acoustic (or amplified) sound on the stage — a keyboard on a DI has none. */
export function plotSources(s: Seating): { id: string; label: string; p: Vec3 }[] {
  return s.sections.filter((q) => q.id !== 'keys').map((q) => ({ id: q.id, label: q.label, p: soundPoint(seatsOf(s, q.id)[0]) }));
}
export type PlotReadout = {
  open: number;
  nom: number;
  mics: { key: string; label: string; worst: { id: string; label: string; s: Spill } | null; from: Vec3 | null; to: Vec3 }[];
  three: ReturnType<typeof worstThreeToOne>;
};
export function plotReadout(setup: EnsembleSetup, s: Seating): PlotReadout {
  const caps = setup.rig ? arrayCapsules(setup.rig.id, setup.rig.params, setup.rig.place).length : 0;
  const singles = setup.singles ?? [];
  const open = caps + singles.length;
  const srcs = plotSources(s);
  const mics = singles.map((m) => {
    const own = m.own;
    const others = srcs.filter((q) => q.id !== m.src);
    const worst = own ? worstSpill({ p: m.p, dir: m.aim, pattern: m.pattern }, own, others) : null;
    return { key: m.key, label: m.label, worst, from: worst ? others.find((q) => q.id === worst.id)!.p : null, to: m.p };
  });
  const sep = singles.filter((m) => m.own).map((m) => ({ key: m.label, p: m.p, own: m.own! }));
  return { open, nom: nomDb(open), mics, three: sep.length >= 2 ? worstThreeToOne(sep) : null };
}
/** Group 4: the equal-distance ring round an array's centre (plan), through
 *  the players' sound points, and the spread of their 3-D distances to it. */
export function equalRing(s: Seating, c: Vec3): { ring: StageRing; spread: number; near: number; far: number } {
  const pts = s.seats.filter((q) => q.kind !== 'conductor').map(soundPoint);
  const plan = pts.map((p) => Math.hypot(p.x - c.x, p.z - c.z));
  const d3 = pts.map((p) => dist(p, c));
  const near = Math.min(...d3);
  const far = Math.max(...d3);
  return { ring: { key: 'ring', c: v3(c.x, 0, c.z), r: plan.reduce((a, b) => a + b, 0) / Math.max(1, plan.length) }, spread: far - near, near, far };
}
const dbWords = (x: number) => `${Math.round(x)} dB`;
/** One close mic's spill, in words (equal source levels, straight paths, no room). */
export function spillWords(m: PlotReadout['mics'][number]): string {
  const w = m.worst;
  if (!w) return `${m.label}: no neighbor on this stage.`;
  const pat = w.s.patternDb == null ? 'and it sits in the pattern’s null' : w.s.patternDb < 1 ? 'and it is in front of the mic — the pattern takes almost nothing off' : `and the mic’s pattern takes off about ${dbWords(w.s.patternDb)} more`;
  return `${m.label}: its own source is ${fmtDist(w.s.rOwn)} away. Its loudest neighbor, the ${w.label}, is ${fmtDist(w.s.rOther)} away and arrives about ${dbWords(w.s.distanceDb)} lower by distance alone, ${pat}.`;
}
const fmtDist = (mm: number) => (mm < 1000 ? `${Math.round(mm / 10)} cm` : fmtM(mm));

/** One mic position (a shared mic, or two back to back): its pickup shape is the
 *  point of the setup, so it is drawn from above too. A stereo pair, from above,
 *  keeps its aims alone: at stage scale lobes would hide the capsules. */
const patternFromAbove = (id?: ArrayPresetId) => !!id && ARRAYS[id].art === 'ldc';
/** group 2: the views a lesson draws (E06: from above only), and a view
 *  that is allowed (the asked one, else the first allowed). */
const viewsFor = (l: Lesson): readonly StageView[] => ensembleOf(l).views ?? ['plan', 'section', 'front'];
const allowView = (l: Lesson, v: StageView): StageView => (viewsFor(l).includes(v) ? v : viewsFor(l)[0]);

/** The web preview harness only (`&setup=<n>`, 1-based; never the production router). */
function devSetupIndex(): number {
  if (!(__DEV__ && Platform.OS === 'web' && typeof window !== 'undefined')) return 0;
  const m = /[?&]setup=(\d+)/.exec(window.location.search);
  return m ? Math.max(0, Number(m[1]) - 1) : 0;
}

type ViewWords = Record<StageView, { label: string; blurb: string; tag: string }>;
const VIEW_WORDS: ViewWords = {
  plan: { label: 'FROM ABOVE', blurb: 'The seating plan as the conductor sees it: the conductor at the bottom, the ensemble beyond.', tag: 'FROM ABOVE · THE CONDUCTOR’S VIEW' },
  section: { label: 'FROM THE SIDE', blurb: 'Cut along the middle and seen from the conductor’s right: heights, rows and how far forward everything is. Anyone hidden behind someone nearer is drawn faint, with a dashed outline; the view from above names everyone.', tag: 'FROM THE SIDE · ALONG THE MIDDLE' },
  front: { label: 'FROM THE HALL', blurb: 'As the audience sees the stage: heights and how wide everything is. Anyone hidden behind someone nearer is drawn faint, with a dashed outline.', tag: 'FROM THE HALL' },
};
/** A group with no conductor, seated for the room: the same drawings, said from the hall. */
const SEATING_VIEW_WORDS: ViewWords = {
  plan: { label: 'FROM ABOVE', blurb: 'The seating plan: the hall and the audience at the bottom, the group beyond.', tag: 'FROM ABOVE · THE SEATING PLAN' },
  section: { label: 'FROM THE SIDE', blurb: 'Cut along the middle and seen from the audience’s right: heights, rows and how far forward everything is. Anyone hidden behind someone nearer is drawn faint, with a dashed outline; the view from above names everyone.', tag: 'FROM THE SIDE · ALONG THE MIDDLE' },
  front: VIEW_WORDS.front,
};
/** Group 4: a stage plot's views, said as the audience sees the stage. */
const PLOT_VIEW_WORDS: ViewWords = {
  plan: { label: 'FROM ABOVE', blurb: 'The stage plot: downstage and the audience at the bottom, the back wall at the top.', tag: 'FROM ABOVE · THE STAGE PLOT' },
  section: { label: 'FROM THE SIDE', blurb: 'Cut along the middle and seen from the audience’s right: heights, and how far upstage everything is.', tag: 'FROM THE SIDE · ALONG THE MIDDLE' },
  front: { label: 'FROM THE FRONT', blurb: 'As the audience sees the stage: heights and how wide everything is.', tag: 'FROM THE AUDIENCE' },
};
const viewWordsOf = (s: Seating): ViewWords => (s.viewer === 'audience' ? PLOT_VIEW_WORDS : stageWho(s) === 'conductor' ? VIEW_WORDS : SEATING_VIEW_WORDS);
function viewParam(view: StageView, setView: (v: StageView) => void, W: ViewWords, allowed: readonly StageView[]): DockParam[] {
  // A lesson drawn from one view only (group 2: E06) has no VIEW chooser.
  if (allowed.length < 2) return [];
  return [
    {
      kind: 'options',
      id: 'view',
      label: 'VIEW',
      valueLabel: W[view].label.replace('FROM ', ''),
      selectedId: view,
      onSelect: (id) => setView(id as StageView),
      sticky: true,
      options: allowed.map((v) => ({ id: v, label: W[v].label, blurb: W[v].blurb })),
    },
  ];
}
function variantParam(p: PageProps): DockParam[] {
  const vs = p.lesson.model.variants;
  if (vs.length < 2) return [];
  const cur = vs.find((v) => v.id === p.variant);
  return [{ kind: 'options', id: 'variant', label: 'SEATING', valueLabel: cur ? variantShort(p.lesson.model.id, cur.id, cur.label) : '', selectedId: p.variant, onSelect: (id) => p.setVariant(id), options: vs.map((v) => ({ id: v.id, label: v.label, blurb: v.blurb })) }];
}

/** "What it is": the ensemble on its stage, as a static figure. */
function StageFigure({ lesson, variant }: { lesson: Lesson; variant: string }) {
  const s = seatingFor(lesson, variant);
  const E = ensembleOf(lesson);
  const st = s.stage;
  const aspect = (st.x1 - st.x0 + 1000) / (st.z1 - st.z0 + 1000);
  return <ExpandableFigure badge={E.meet.figureBadge} title={E.meet.figureTitle} aspect={aspect} render={(w: number, h: number) => <EnsembleStage w={w} h={h} seating={s} view="plan" accessibilityLabel={`${E.meet.figureTitle}, from above as the ${stageWho(s)} sees it: ${s.sections.map((q) => q.label).join(', ')}.`} />} />;
}

/* ═══════════════════ 1 · MEET IT ═══════════════════ */
export function EnsembleMeet(p: PageProps) {
  const { lesson, journey, variant, answers, onAnswered } = p;
  const E = ensembleOf(lesson);
  const s = seatingFor(lesson, variant);
  const VW = viewWordsOf(s);
  const [view, setView] = useState<StageView>(() => allowView(lesson, 'plan'));
  const [secId, setSecId] = useState<string | null>(null);
  const secs = s.sections;
  // group 2: singers, not players; a shared mic, not a main pair.
  const voices = secs.every((q) => q.family === 'voices');
  const who = voices ? 'singer' : 'player';
  const mainWord = E.meet.mainRig?.label ?? 'main pair';
  const sec = secs.find((q) => q.id === secId) ?? null;
  const pick = (id: string) => setSecId(id);
  const idx = Math.max(0, secs.findIndex((q) => q.id === secId));
  const players = sec ? seatsOf(s, sec.id) : [];
  const centre = sec ? players.map((q) => q.p).reduce((a, b) => v3(a.x + b.x / players.length, 0, a.z + b.z / players.length), v3(0, 0, 0)) : null;

  // WHERE THE SOUND LEAVES: one family at a time, and the main position's view.
  const families = useMemo(() => [...new Set(secs.map((q) => q.family))], [secs]);
  const [famPicked, setFam] = useState<string>('all');
  // One family: its arcs ARE every section's, so there is nothing to choose.
  // A pick from another seating that has no such family here falls back too.
  const manyFamilies = families.length > 1;
  const fam = manyFamilies && families.some((f) => f === famPicked) ? famPicked : 'all';
  const [view2, setView2] = useState<StageView>(() => allowView(lesson, 'section'));
  const [showMain, setShowMain] = useState(true);
  const radiate = useMemo(() => (fam === 'all' ? secs.map((q) => q.id) : secs.filter((q) => q.family === fam).map((q) => q.id)), [fam, secs]);
  const M = E.meet.mainAtBy?.[variant] ?? E.meet.mainAt;
  const nf = nearFar(s, M);
  const dNear = dist(M, soundPoint(nf.near));
  const dFar = dist(M, soundPoint(nf.far));
  const bias = frontBackDb(M, soundPoint(nf.near), soundPoint(nf.far));
  const famWord = (f: string) => (f === 'all' ? 'EVERY SECTION' : f.toUpperCase());
  const MR = E.meet.mainRig;
  // Memoised (L5-R1-02): a fresh rig per render re-ran the stage's box, labels and corner search.
  const rigM: StageRig[] = useMemo(() => (showMain ? [{ key: 'main', id: MR?.id ?? 'ab', place: { c: M, face: MR?.face ?? 0, tilt: MR?.tilt ?? 25 }, mount: s.podium && !MR ? { kind: 'boom', reach: 1500 } : { kind: 'stand' } }] : []), [showMain, MR, M, s.podium]);

  const steps: MikingStep[] = [
    startStep(lesson, journey, ''),
    factsStep(lesson, <StageFigure lesson={lesson} variant={variant} />),
    {
      key: 'parts',
      title: 'The sections',
      kind: 'TRY',
      layout: 'rack',
      rack: {
        render: (w, h) => <EnsembleStage w={w} h={h} seating={s} view={view} hi={secId} onTapSection={pick} accessibilityLabel={`${lesson.model.name}, ${VW[view].tag.toLowerCase()}.${sec ? ` Highlighted: the ${sec.label}, ${centre ? sideWords(centre, 600, sideViewer(s)) : ''}.` : ''}`} />,
        badge: `${VW[view].tag} · tap a section to name it · amber outline = the one you picked · a typical layout`,
        bezel: [
          { k: 'SECTION', v: secId === 'cond' ? 'CONDUCTOR' : sec ? sec.short : 'TAP ONE', flex: 1.6 },
          { k: voices ? 'SINGERS' : 'PLAYERS', v: sec ? `${players.length}` : '—', flex: 0.8 },
        ],
        params: [
          tapsWhenFew(
            {
              kind: 'fader',
              id: 'sec',
              label: 'SECTION',
              value: secs.length > 1 ? idx / (secs.length - 1) : 0,
              onChange: (v) => {
                const q = secs[Math.round(v * (secs.length - 1))];
                if (q) pick(q.id);
              },
              format: () => (sec ? `${sec.short} · ${players.length} ${players.length === 1 ? who : `${who}s`}` : `step through the ${secs.length} sections`),
              formatShort: () => (sec ? sec.short.slice(0, 9) : 'PICK'),
            },
            secs.length,
            secs.findIndex((q) => q.id === secId),
            (i) => secs[i].short,
            (i) => pick(secs[i].id),
          ),
          ...viewParam(view, setView, VW, viewsFor(lesson)),
          ...variantParam(p),
        ],
        initialParam: 'sec',
      },
      well: (
        <>
          <Landing looking={`${VW[view].tag.toLowerCase()} · ${s.label.toLowerCase()}`} prompt={`Tap a section on the stage — or step through SECTION — to see what it is and where it sits.${viewsFor(lesson).length > 1 ? ' Switch VIEW to see heights and rows.' : ''}`} />
          {sec && centre ? (
            <Card>
              <Point title={`${sec.label.toUpperCase()} · ${players.length} ${(players.length === 1 ? who : `${who}s`).toUpperCase()}`}>{`${sideWords(centre, 600, sideViewer(s))[0].toUpperCase()}${sideWords(centre, 600, sideViewer(s)).slice(1)}. ${sec.radiates}`}</Point>
            </Card>
          ) : secId === 'cond' ? (
            <Card>
              <Point title="THE CONDUCTOR">{s.podium ? 'On the podium in front, facing the ensemble. Left and right on this page are the conductor’s, looking toward the group: the conductor’s left is the left side of the plan.' : 'This group plays without a conductor.'}</Point>
            </Card>
          ) : (
            <Note>{E.meet.sectionsNote}</Note>
          )}
          <Body>{s.blurb}</Body>
        </>
      ),
    },
    {
      key: 'leaves',
      title: 'Where the sound leaves',
      kind: 'LEARN',
      layout: 'rack',
      rack: {
        render: (w, h) => <EnsembleStage w={w} h={h} seating={s} view={view2} radiate={radiate} rigs={rigM} aims={false} wedge={false} accessibilityLabel={`Where the sound leaves ${famWord(fam).toLowerCase()}: blue arcs from each ${voices ? 'singer’s mouth' : 'player’s instrument'}. ${showMain ? `A ${mainWord} ${fmtM(-M.y)} up: the nearest ${who} is ${fmtM(dNear)} from it, the farthest ${fmtM(dFar)}, about ${bias.toFixed(0)} dB apart by distance alone.` : ''}`} />,
        badge: 'Blue arcs = where the sound leaves, not how loud · a simplified picture: straight paths, no room',
        bezel: [
          ...(manyFamilies ? [{ k: 'FAMILY', v: famWord(fam), flex: 1.4 }] : []),
          { k: 'NEAREST', v: showMain ? fmtM(dNear) : '—', flex: 1 },
          { k: 'FARTHEST', v: showMain ? fmtM(dFar) : '—', flex: 1 },
          { k: 'BY DISTANCE', v: showMain ? `${bias.toFixed(0)} dB` : '—', flex: 1 },
        ],
        params: [
          ...(manyFamilies ? [{ kind: 'options' as const, id: 'fam', label: 'FAMILY', valueLabel: famWord(fam).split(' ')[0], selectedId: fam, onSelect: setFam, sticky: true, options: [{ id: 'all', label: 'EVERY SECTION', blurb: 'All the arcs at once.' }, ...families.map((f) => ({ id: f, label: f.toUpperCase(), blurb: secs.filter((q) => q.family === f).map((q) => q.label).join(', ') }))] }] : []),
          { kind: 'toggle', id: 'main', label: `${(MR ? 'MIC' : 'MAIN PAIR')} ${showMain ? 'ON' : 'OFF'}`, value: showMain, onToggle: () => setShowMain((x) => !x) },
          ...viewParam(view2, setView2, VW, viewsFor(lesson)),
          ...variantParam(p),
        ],
        initialParam: manyFamilies ? 'fam' : 'main',
      },
      well: (
        <>
          <Landing looking={voices ? 'Where the sound leaves each singer' : 'Where the sound leaves each instrument'} prompt={voices ? `The arcs show how each singer’s voice leaves the mouth and travels forward. Then read how far the nearest and farthest singers are from the ${mainWord}.` : `${manyFamilies ? 'Choose a FAMILY: the' : 'The'} arcs show where each instrument’s sound leaves it. Then read how far the nearest and farthest players are from a main pair.`} />
          <Card>
            {(fam === 'all' ? secs : secs.filter((q) => q.family === fam)).slice(0, 6).map((q) => (
              <Point key={q.id} title={q.label.toUpperCase()}>
                {q.radiates}
              </Point>
            ))}
          </Card>
          <Note>{E.meet.soundNote}</Note>
          {showMain ? <Body>{`At the ${mainWord}, ${fmtM(-M.y)} up: the nearest ${who} is ${fmtM(dNear)} away, the farthest ${fmtM(dFar)} — about ${bias.toFixed(0)} dB apart by distance alone (calculated from the drawing). ${voices ? 'The singers even out much of that difference themselves, by how they sing and where they stand; the mic hears the balance they make.' : 'The players and the hall even out much of that difference; the pair hears the balance they make.'}`}</Body> : null}
        </>
      ),
    },
    {
      key: 'check',
      title: 'Check',
      kind: 'CHECK',
      layout: 'read',
      body: (
        <>
          <Card>
            {lesson.sound.stages.map((q) => (
              <Point key={q.title} title={q.title.toUpperCase()}>
                {q.text}
              </Point>
            ))}
          </Card>
          <ScenarioList items={lesson.scenarios.filter((q) => q.page === 'meet')} answers={answers} onAnswered={onAnswered} />
        </>
      ),
    },
  ];
  return <PageSteps steps={steps} />;
}

/* ═══════════════════ 2 · STARTING SETUPS ═══════════════════ */
function SetupCard({ s, seating }: { s: EnsembleSetup; seating: Seating }) {
  const r = s.rig;
  return (
    <View style={styles.card}>
      <Text style={styles.role}>{s.role}</Text>
      <Text style={styles.title}>{s.title}</Text>
      <Text style={styles.line}>
        <Text style={styles.key}>{'MICS · '}</Text>
        {s.mics}
      </Text>
      <Text style={styles.line}>
        <Text style={styles.key}>{'START · '}</Text>
        {s.start}
      </Text>
      {r ? (
        <Text style={styles.line}>
          <Text style={styles.key}>{'THE ARRAY · '}</Text>
          {s.arrayWords?.what ?? ARRAYS[r.id].what}
        </Text>
      ) : null}
      <Text style={styles.tendency}>
        <Text style={styles.key}>{'WHAT TO EXPECT · '}</Text>
        {s.line}
      </Text>
      {r ? (
        <Text style={styles.line}>
          <Text style={styles.key}>{'CHECK · '}</Text>
          {s.arrayWords?.check ?? ARRAYS[r.id].check}
        </Text>
      ) : null}
      {seating.podium && r ? <Text style={styles.small}>{`Height ${fmtStage(-r.place.c.y)} above the floor; ${r.place.c.z >= 0 ? `${fmtStage(r.place.c.z)} in front of the front row` : `${fmtStage(-r.place.c.z)} behind the front row`}.`}</Text> : null}
      {s.di?.length ? (
        <Text style={styles.line}>
          <Text style={styles.key}>{'DI · '}</Text>
          {`${s.di.map((id) => seating.sections.find((q) => q.id === id)?.label ?? id).join(', ')}: a line output or DI box, no mic.`}
        </Text>
      ) : null}
      {s.roles ? (
        <Text style={styles.line}>
          <Text style={styles.key}>{'ROLES · '}</Text>
          {s.roles}
        </Text>
      ) : null}
    </View>
  );
}

/** Group 4: the stage plot's readouts under a setup card (derived; said once
 *  as a simplified picture). */
function PlotCard({ r }: { r: PlotReadout }) {
  return (
    <Card>
      <Point title={`OPEN MICS · ${r.open}`}>{r.open > 1 ? `Each doubling of open mics costs about 3 dB of gain before feedback. With ${r.open} open mics, you have about ${r.nom.toFixed(1)} dB less margin before feedback than with one (MARGIN LOST). Close the ones a song does not need.` : 'One open mic: the most gain before feedback this plot can have.'}</Point>
      {r.mics.length ? (
        <Point title="WHAT ELSE EACH CLOSE MIC HEARS">{r.mics.map((m) => spillWords(m)).join(' ')}</Point>
      ) : null}
      {r.three ? <Point title={`3:1 · ${r.three.ok ? 'MET' : 'NOT MET'}`}>{`The tightest case is ${r.three.a} and ${r.three.b}: they are ${fmtDist(r.three.apart)} apart, and the guideline asks for ${fmtDist(r.three.need)} (3 × the farther mic’s distance to its own source).${r.three.ok ? '' : ' Move a mic closer to its source, move the sources apart, or accept the bleed as part of the sound.'}`}</Point> : null}
      <Text style={styles.small}>A simplified picture: equal source levels, straight paths, ideal patterns, no room — what the drawing implies, not a measurement.</Text>
    </Card>
  );
}

export function EnsembleSetups(p: PageProps) {
  const { lesson, variant, onInteractive, interactiveDone, chooseStart, answers, onAnswered } = p;
  const E = ensembleOf(lesson);
  const s = seatingFor(lesson, variant);
  const list = setupsFor(lesson, variant);
  const core = list.filter((q) => q.core);
  const [idx, setIdx] = useState(devSetupIndex);
  const i = Math.min(idx, Math.max(0, list.length - 1));
  const sel = list[i] as EnsembleSetup | undefined;
  const [view, setView] = useState<StageView>(() => allowView(lesson, sel?.view ?? 'section'));
  const [seen, setSeen] = useState<ReadonlySet<string>>(() => new Set());
  useEffect(() => {
    if (sel?.view) setView(allowView(lesson, sel.view));
  }, [sel?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!sel) return;
    setSeen((prev) => (prev.has(`${variant}|${sel.id}`) ? prev : new Set([...prev, `${variant}|${sel.id}`])));
    chooseStart?.(sel.id);
  }, [sel?.id, variant]); // eslint-disable-line react-hooks/exhaustive-deps
  const seenCore = core.filter((q) => seen.has(`${variant}|${q.id}`)).length;
  useEffect(() => {
    if (core.length && seenCore >= core.length && !interactiveDone.has('setupsSeen')) onInteractive('setupsSeen');
  }, [seenCore, core.length, interactiveDone, onInteractive]);
  // Memoised per setup (L5-R1-03): stepping SETUP fast re-drew every stage piece twice (the seen list update).
  const st = useMemo(() => (sel ? stageOf(sel) : { rigs: [], singles: [] }), [sel]);
  const c = sel?.rig?.place.c ?? sel?.singles?.[0]?.p ?? null;
  const a11y = sel ? `${sel.role}: ${sel.title}. ${sel.mics} ${sel.start}` : 'No setup.';
  const around = aroundItems(lesson.setting.items);
  const VW = viewWordsOf(s);
  // Group 4: a stage plot's derived readouts and the spill paths drawn.
  const plot = useMemo(() => (E.plot && sel ? plotReadout(sel, s) : null), [E.plot, sel, s]);
  const spillPaths: StageSpill[] = useMemo(() => (plot ? plot.mics.filter((m) => m.from).map((m) => ({ key: `sp:${m.key}`, from: m.from!, to: m.to })) : []), [plot]);
  const eq = useMemo(() => (E.ring && sel?.rig ? equalRing(s, sel.rig.place.c) : null), [E.ring, sel, s]);
  const eqRings = useMemo(() => (eq ? [eq.ring] : []), [eq]);
  const bezel: BezelItem[] = plot
    ? [
        { k: 'SETUP', v: sel ? `${i + 1}` : '—', flex: 0.8 },
        { k: 'OPEN MICS', v: `${plot.open}`, flex: 1 },
        { k: 'MARGIN LOST', v: plot.open > 1 ? `${plot.nom.toFixed(1)} dB` : '0 dB', flex: 1 },
      ]
    : [
        { k: 'SETUP', v: sel ? `${i + 1}` : '—', flex: 0.8 },
        { k: 'ARRAY', v: sel?.short ?? (sel?.rig ? ARRAYS[sel.rig.id].short : sel ? ((sel.singles?.length ?? 0) > 1 ? 'CLOSE MICS' : 'SPOT') : '—'), flex: 1.1 },
        { k: 'HEIGHT', v: c ? fmtM(-c.y) : '—', flex: 0.9 },
      ];
  const steps: MikingStep[] = [
    {
      key: 'setups',
      title: 'Starting setups',
      kind: 'WATCH',
      layout: 'rack',
      rack: {
        render: (w, h) => (sel ? <EnsembleStage w={w} h={h} seating={s} view={view} rigs={st.rigs} singles={st.singles} spill={spillPaths} rings={eqRings} dims detail={!!sel.rig && ARRAYS[sel.rig.id].family !== 'single'} lobes={view !== 'plan' || patternFromAbove(sel.rig?.id)} focus={sel.focus} accessibilityLabel={a11y} /> : <Text style={styles.missing}>No starting setup for this seating.</Text>),
        badge: plot ? 'Placed for you · amber dashed = where each mic points · coral dots = the loudest neighbor reaching each close mic · the corner box = the array’s exact shape' : 'Placed for you · amber dashed = where each mic points · white = height and distance · the corner box = the array’s exact shape',
        bezel,
        params: [
          ...faderUnlessFew(list.length, {
            kind: 'fader',
            id: 'setup',
            label: 'SETUP',
            value: list.length > 1 ? i / (list.length - 1) : 0,
            onChange: (v) => setIdx(Math.round(v * (list.length - 1))),
            format: () => (sel ? `${sel.role.toLowerCase()}` : 'no setup'),
            formatShort: () => `${i + 1}`,
          }),
          { kind: 'options', id: 'pick', label: 'SETUPS', valueLabel: sel ? sel.role.split(' ')[0] : '—', selectedId: sel?.id ?? null, onSelect: (id) => setIdx(Math.max(0, list.findIndex((q) => q.id === id))), sticky: true, options: list.map((q) => ({ id: q.id, label: `${q.role} · ${q.title}`, blurb: q.line })) },
          ...viewParam(view, setView, VW, viewsFor(lesson)),
          ...variantParam(p),
        ],
        initialParam: 'setup',
      },
      well: (
        <>
          <Landing looking={sel ? `${sel.role} · ${VW[view].tag.toLowerCase()}` : s.label} prompt={`Step through SETUP. Each one is drawn on the stage: the stand, the bar or boom, each mic, where it points (amber) and its height and distance (white).${viewsFor(lesson).length > 1 ? ' Switch VIEW for heights or the plan.' : ''}`} />
          {sel ? <SetupCard s={sel} seating={s} /> : <Note>No starting setup for this seating — try another in the controls below.</Note>}
          {eq ? (
            <Card>
              <Point title={`EQUAL DISTANCE · ${fmtDist(eq.spread)} SPREAD`}>{`The players are ${fmtDist(eq.near)} to ${fmtDist(eq.far)} from the array’s center (the white dotted ring, seen from above). The more alike those distances are, the more evenly the array hears the players — moving a player is often the simplest balance control.`}</Point>
            </Card>
          ) : null}
          {plot ? <PlotCard r={plot} /> : null}
          <Body>The Placement Studio starts from the last setup you look at.</Body>
        </>
      ),
    },
    {
      key: 'around',
      title: 'What else the mics hear',
      kind: 'LEARN',
      layout: 'read',
      body: (
        <>
          <Body>{`Before you choose a setup, look at what reaches the mics besides the ${lesson.noun.one}, what the stands and the mics must stay clear of, and what changes for a recording or a live show.`}</Body>
          {around.near.length ? (
            <Card>
              <Text style={styles.key}>AROUND IT</Text>
              {around.near.map((it) => (
                <Point key={it.id} title={`${it.tag} · ${it.label.toUpperCase()}`}>
                  {it.note}
                </Point>
              ))}
            </Card>
          ) : null}
          <Card>
            <Text style={styles.key}>LIVE (WITH A PA)</Text>
            <Body>{lesson.setting.stage}</Body>
            {around.stage.map((it) => (
              <Point key={it.id} title={`${it.tag} · ${it.label.toUpperCase()}`}>
                {it.note}
              </Point>
            ))}
          </Card>
          <Card>
            <Text style={styles.key}>A RECORDING</Text>
            <Body>{lesson.setting.studio}</Body>
            {around.studio.map((it) => (
              <Point key={it.id} title={`${it.tag} · ${it.label.toUpperCase()}`}>
                {it.note}
              </Point>
            ))}
          </Card>
        </>
      ),
    },
    {
      key: 'before',
      title: 'Before any mic',
      kind: 'CHECK',
      layout: 'read',
      body: (
        <>
          <Card>
            {E.before.map((q) => (
              <Point key={q.title} title={q.title}>
                {q.text}
              </Point>
            ))}
          </Card>
          <Note tone="warn">{E.safety}</Note>
          <ScenarioList items={lesson.scenarios.filter((q) => q.page === 'setups')} answers={answers} onAnswered={onAnswered} />
        </>
      ),
    },
  ];
  return <PageSteps steps={steps} />;
}

/* ═══════════════════ 4 · THE PLACEMENT STUDIO (the main array) ═══════════════════ */
const AXIS: Record<Axis, { label: string; blurb: string; lo: number; hi: number }> = {
  h: { label: 'UP–DOWN', blurb: 'The array’s height above the floor.', lo: 1200, hi: 4500 },
  z: { label: 'TOWARD–AWAY', blurb: 'Closer to the players, or back toward the hall.', lo: -1500, hi: 4000 },
  x: { label: 'ACROSS', blurb: 'To the left or right.', lo: -3000, hi: 3000 },
};

export { arrayClear } from './seating.ts';

/** Where a ZONE pick puts the array's center (fix round 2026-11-14, F9 item
 *  3): the box's middle, else the first clear point of a 3 × 3 × 3 grid
 *  inside it, middle first; else the middle (the page then says what it
 *  would touch, and the rest earns nothing). Always INSIDE the box. Pure. */
export function landInZone(box: { min: Vec3; max: Vec3 }, clear: (p: Vec3) => boolean): Vec3 {
  const at = (fx: number, fy: number, fz: number) => v3(box.min.x + (box.max.x - box.min.x) * fx, box.min.y + (box.max.y - box.min.y) * fy, box.min.z + (box.max.z - box.min.z) * fz);
  const mid = at(0.5, 0.5, 0.5);
  if (clear(mid)) return mid;
  const f = [0.5, 0.25, 0.75];
  for (const fy of f) for (const fz of f) for (const fx of f) {
    const p = at(fx, fy, fz);
    if (clear(p)) return p;
  }
  return mid;
}

export function EnsemblePlacement(p: PageProps) {
  const { lesson, variant, answers, onAnswered, onInteractive, interactiveDone, startFrom } = p;
  const E = ensembleOf(lesson);
  const s = seatingFor(lesson, variant);
  // Group 4: a stage plot's MOVE ranges and its words from the audience's side.
  const who = stageWho(s);
  const them = s.sections.every((q) => q.family === 'voices') ? 'singers' : 'players';
  const front = s.viewer === 'audience' ? 'the front line of the band' : 'the front row';
  const AX: Record<Axis, { label: string; blurb: string; lo: number; hi: number }> = {
    h: { ...AXIS.h, ...E.placeAxes?.h },
    z: { ...AXIS.z, ...E.placeAxes?.z, blurb: s.viewer === 'audience' ? 'Upstage toward the back wall, or downstage toward the audience.' : `Closer to the ${them}, or back toward the hall.` },
    x: { ...AXIS.x, ...E.placeAxes?.x, blurb: `To the ${who}’s left or right.` },
  };
  const VW = viewWordsOf(s);
  const list = setupsFor(lesson, variant).filter((q) => q.rig);
  const workedId = E.worked[variant] ?? list[0]?.id;
  const worked = list.find((q) => q.id === workedId) ?? list[0];
  const fromStart = list.find((q) => q.id === startFrom) ?? worked;
  const zones = E.placeZones.filter((z) => !z.variants || z.variants.includes(variant));

  /* WATCH: the worked example. */
  const [exStep, setExStep] = useState(0);
  const exRig = worked?.rig;
  const exCaps = useMemo(() => (exRig ? arrayCapsules(exRig.id, exRig.params, exRig.place) : []), [exRig]);
  const exC = exRig?.place.c ?? v3(0, -3000, 1000);
  const WW = E.workedWords;
  const av = (v: StageView) => allowView(lesson, v);
  const single = exRig ? ARRAYS[exRig.id].family === 'single' : false;
  const pieces = exRig
    ? [
        { title: 'WHERE TO BEGIN', text: `${worked!.title}. ${WW.begin}`, view: av('plan'), cell: 0 },
        { title: single ? 'THE MIC' : 'THE ARRAY', text: `${ARRAYS[exRig.id].name}: ${ARRAYS[exRig.id].what}`, view: av('plan'), cell: 0 },
        { title: 'THE HEIGHT', text: WW.height ?? `${fmtStage(-exC.y)} above the floor — high enough to see past the nearest players to the ones behind. A higher position hears more of the hall and of the players at the back; a lower one hears more of the nearest players.`, view: av('section'), cell: 1 },
        { title: 'HOW FAR FORWARD', text: WW.forward ?? `${exC.z >= 0 ? `${fmtStage(exC.z)} in front of the front row` : `${fmtStage(-exC.z)} behind the front row`}${s.podium ? ', over or just behind the podium' : ''}. Moving closer tends to give more direct sound and more weight to the nearest players; farther back, more blend and more of the room.`, view: av('section'), cell: 2 },
        { title: 'THE AIM', text: WW.aim ?? `${ARRAYS[exRig.id].recordingAngle ? `Facing the middle of the ensemble; its ${ARRAYS[exRig.id].recordingAngle}° recording angle (the amber wedge) should take in the whole width.` : 'Facing the middle of the ensemble, tilted down toward it.'} To change what it covers, move the whole array, not just one of its mics.`, view: av('plan'), cell: 3 },
        { title: 'CLEARANCE', text: WW.clearance, view: av('front'), cell: 3 },
      ]
    : [];
  const wk = pieces[exStep];
  const exNF = nearFar(s, exC);
  const exBias = frontBackDb(exC, soundPoint(exNF.near), soundPoint(exNF.far));

  /* PLACE: start from a setup and move the array. */
  const [startId, setStartId] = useState(fromStart?.id ?? '');
  const start = list.find((q) => q.id === startId) ?? fromStart;
  const [preset, setPreset] = useState<ArrayPresetId>(start?.rig?.id ?? 'ab');
  const [params, setParams] = useState<ArrayParams>(start?.rig?.params ?? {});
  const [c, setC] = useState<Vec3>(start?.rig?.place.c ?? v3(0, -3000, 1500));
  const [rest, setRest] = useState<Vec3>(c);
  // MOVE and VIEW stay paired: whatever is being moved is what the glass shows.
  const axes = axesFor(viewsFor(lesson));
  const [axis, setAxis] = useState<Axis>(axes[0]);
  const [view, setView] = useState<StageView>(() => allowView(lesson, 'section'));
  const pickAxis = (a: Axis) => {
    setAxis(a);
    setView((v) => viewForAxis(a, v, viewsFor(lesson)));
  };
  const pickView = (v: StageView) => {
    setView(v);
    setAxis((a) => axisForView(v, a, axes));
  };
  const seesHeight = axes.includes('h');
  const [visited, setVisited] = useState<ReadonlySet<string>>(() => new Set());
  const [moved, setMoved] = useState(false);
  const [pickedZone, setPickedZone] = useState<string | null>(null);
  const [predicted, setPredicted] = useState<string | null>(null);
  const cRef = useRef(c);
  cRef.current = c;
  const liveStep = useRef<number | null>(null);
  const face = start?.rig?.place.face ?? 0;
  const tilt = start?.rig?.place.tilt ?? 25;
  const mount: ArrayMount = useMemo(() => start?.rig?.mount ?? { kind: 'stand' }, [start]);
  const pickStart = (id: string) => {
    const q = list.find((x) => x.id === id);
    if (!q?.rig) return;
    setStartId(id);
    setPreset(q.rig.id);
    setParams(q.rig.params ?? {});
    setC(q.rig.place.c);
    setRest(q.rig.place.c);
    // A start a setup gives earns nothing (L5-R1-04): only a learner's own rest counts.
    setMoved(false);
    setPickedZone(null);
  };
  // ARRAY switch (L5-R1-05): the old array's spacing/angle is not this one's —
  // take this array's own starting geometry (else its default).
  const pickPreset = (id: ArrayPresetId) => {
    setPreset(id);
    setParams(start?.rig?.id === id ? start.rig.params ?? {} : list.find((q) => q.rig!.id === id)?.rig?.params ?? {});
  };
  // SEATING changed while away (L5-R1-06): the old seating's start is not on this stage.
  const seenVariant = useRef(variant);
  useEffect(() => {
    if (seenVariant.current === variant) return;
    seenVariant.current = variant;
    if (fromStart?.rig) pickStart(fromStart.id);
  }, [variant]); // eslint-disable-line react-hooks/exhaustive-deps
  const place: ArrayPlacement = useMemo(() => ({ c, face, tilt }), [c, face, tilt]);
  const caps = useMemo(() => arrayCapsules(preset, params, place), [preset, params, c.x, c.y, c.z, face, tilt]); // eslint-disable-line react-hooks/exhaustive-deps
  const foot = mount.kind === 'boom' ? v3(c.x - Math.sin(face * (Math.PI / 180)) * mount.reach, 0, c.z + Math.cos(face * (Math.PI / 180)) * mount.reach) : v3(c.x, 0, c.z);
  const blocked = arrayClear(s, caps, foot);
  // The ZONE key (fix round 2026-11-14, F9 item 3: the 13 group lessons had no
  // zone jump, only MOVE). A pick lands the array's center inside that zone,
  // clear of the players where the zone allows it, counts like the learner's
  // own rest, and is the zone the words report while the center stays in it
  // (zones may overlap; the first in the list used to win).
  const inBox = (z: (typeof zones)[number], p: Vec3) => p.x >= z.box.min.x && p.x <= z.box.max.x && p.y >= z.box.min.y && p.y <= z.box.max.y && p.z >= z.box.min.z && p.z <= z.box.max.z;
  const zone = (pickedZone ? zones.find((z) => z.id === pickedZone && inBox(z, rest)) : undefined) ?? zones.find((z) => inBox(z, rest)) ?? null;
  const goZone = (id: string) => {
    const z = zones.find((q) => q.id === id);
    if (!z) return;
    const q = landInZone(z.box, (p) => {
      const ft = mount.kind === 'boom' ? v3(p.x - Math.sin(face * (Math.PI / 180)) * mount.reach, 0, p.z + Math.cos(face * (Math.PI / 180)) * mount.reach) : v3(p.x, 0, p.z);
      return !arrayClear(s, arrayCapsules(preset, params, { c: p, face, tilt }), ft);
    });
    setC(q);
    setRest(q);
    setMoved(true);
    setPickedZone(id);
  };
  useEffect(() => {
    // Only where the learner rested it (the start a setup gives earns nothing).
    if (moved && zone && !blocked) setVisited((prev) => (prev.has(zone.id) ? prev : new Set([...prev, zone.id])));
  }, [zone?.id, blocked, rest, moved]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (visited.size >= 2 && !interactiveDone.has('twoZones')) onInteractive('twoZones');
  }, [visited, interactiveDone, onInteractive]);
  const nf = nearFar(s, c);
  const bias = frontBackDb(c, soundPoint(nf.near), soundPoint(nf.far));
  const ed = edges(s);
  const dtEdge = Math.max(Math.abs(dtLR(caps, soundPoint(ed.left))), Math.abs(dtLR(caps, soundPoint(ed.right))));
  const ra = ARRAYS[preset].recordingAngle;
  const inside = ra ? s.sections.filter((q) => insideRecordingAngle(preset, place, soundPoint(seatsOf(s, q.id)[0])) === true).length : 0;
  const axisVal = axis === 'h' ? -c.y : axis === 'z' ? c.z : c.x;
  const A = AX[axis];
  const withAxis = (q: Vec3, v: number) => (axis === 'h' ? v3(q.x, -v, q.z) : axis === 'z' ? v3(q.x, q.y, v) : v3(v, q.y, q.z));
  const presets = [...new Set(list.map((q) => q.rig!.id))];
  const def = ARRAYS[preset];
  const geom = def.spacing ? { key: 'spacing' as const, r: def.spacing, unit: 'mm', label: 'SPACING' } : def.angle ? { key: 'angle' as const, r: def.angle, unit: '°', label: 'ANGLE' } : def.turn ? { key: 'turn' as const, r: def.turn, unit: '°', label: 'TURN OUT' } : null;
  const gv = geom ? Math.max(geom.r.min, Math.min(geom.r.max, params[geom.key] ?? geom.r.def)) : 0;
  const params2: DockParam[] = [
    {
      kind: 'fader',
      id: 'move',
      label: 'MOVE',
      value: Math.max(0, Math.min(1, (axisVal - A.lo) / (A.hi - A.lo))),
// A PREVIEW lane: the lane prints format(v) while the finger rides it; the
      // page state (and its picture) moves once, on release (onCommit) — a
      // setState here re-rendered the whole page every frame (slider audit 2026-10-14).
      // LIVE but cheap (2026-10-14, after the lane cap moved to the UI thread): the
      // picture follows the finger, and the page re-renders only when the
      // SNAPPED step changes — not every frame. onCommit still settles once.
      onChange: (v) => {
        const x = Math.round((A.lo + v * (A.hi - A.lo)) / 50) * 50;
        if (x === liveStep.current) return;
        liveStep.current = x;
        setC(withAxis(cRef.current, x));
      },
      onCommit: (v) => {
        liveStep.current = null;
        const at = withAxis(cRef.current, Math.round((A.lo + v * (A.hi - A.lo)) / 50) * 50);
        const n = seesHeight ? at : settleHeight(at, zones);
        setC(n);
        setRest(n);
        setMoved(true);
      },
      format: (v) => {
        const x = Math.round((A.lo + v * (A.hi - A.lo)) / 50) * 50;
        return axis === 'h' ? `${fmtStage(x)} above the floor` : axis === 'z' ? (x >= 0 ? `${fmtStage(x)} in front of ${front}` : `${fmtStage(-x)} behind ${front}`) : acrossWords(x);
      },
      formatShort: () => (axis === 'h' ? fmtM(-c.y) : axis === 'z' ? fmtM(c.z) : acrossKey(c.x)),
      chooser: { title: 'MOVE THE ARRAY', selectedId: axis, onSelect: (id) => pickAxis(id as Axis), options: axes.map((k) => ({ id: k, label: AX[k].label, blurb: AX[k].blurb })) },
    },
    ...(geom
      ? [
          {
            kind: 'fader' as const,
            id: 'geom',
            label: geom.label,
            value: (gv - geom.r.min) / (geom.r.max - geom.r.min),
            onChange: (v: number) => setParams((q) => ({ ...q, [geom.key]: Math.round(geom.r.min + v * (geom.r.max - geom.r.min)) })),
            format: () => (geom.key === 'spacing' ? `${Math.round(gv / 10)} cm apart` : `${Math.round(gv)}°`),
            formatShort: () => (geom.key === 'spacing' ? `${Math.round(gv / 10)} cm` : `${Math.round(gv)}°`),
            home: (geom.r.def - geom.r.min) / (geom.r.max - geom.r.min),
          },
        ]
      : []),
    { kind: 'options', id: 'array', label: 'ARRAY', valueLabel: def.short, selectedId: preset, onSelect: (id) => pickPreset(id as ArrayPresetId), sticky: true, options: presets.map((id) => ({ id, label: ARRAYS[id].name, blurb: ARRAYS[id].what })) },
    { kind: 'options', id: 'start', label: 'START', valueLabel: (start?.role ?? '').split(' ')[0], selectedId: startId, onSelect: pickStart, options: list.map((q) => ({ id: q.id, label: `Start from: ${q.role} · ${q.title}`, blurb: q.start })) },
    ...viewParam(view, pickView, VW, viewsFor(lesson)),
    ...(zones.length ? [{ kind: 'options' as const, id: 'zone', label: 'ZONE', valueLabel: zone ? 'IN ZONE' : 'GO TO', selectedId: zone?.id ?? null, onSelect: goZone, options: zones.map((z) => ({ id: z.id, label: z.label, blurb: z.band })) }] : []),
  ];
  // Group 4: a small group's equal-distance ring and the spread of distances.
  const eqNow = E.ring ? equalRing(s, c) : null;
  // group 2: one mic (a shared vocal mic) has no sides to time: its nearest singer instead.
  const one = def.family === 'single';
  const dNearNow = dist(c, soundPoint(nf.near));
  const bezel: BezelItem[] = [
    { k: 'HEIGHT', v: fmtM(-c.y), flex: 0.9 },
    eqNow ? { k: 'SPREAD', v: fmtDist(eqNow.spread), flex: 0.9 } : { k: c.z >= 0 ? 'IN FRONT' : 'BEHIND', v: fmtM(Math.abs(c.z)), flex: 0.9 },
    { k: 'NEAR / FAR', v: `${bias.toFixed(0)} dB`, flex: 1 },
    one ? { k: 'NEAREST', v: `${Math.round(dNearNow / 10)} cm`, flex: 0.9 } : ra ? { k: `IN ${ra}°`, v: `${inside} / ${s.sections.length}`, flex: 0.9 } : { k: 'EDGES Δt', v: `${dtEdge.toFixed(1)} ms`, flex: 1 },
    { k: 'ZONE', v: blocked ? 'BLOCKED' : zone ? 'IN ZONE' : '—', tint: blocked ? '#ff6b5e' : zone ? '#5bff85' : undefined, flex: 1 },
  ];
  const nowWords = `${def.name}: ${fmtStage(-c.y)} up, ${c.z >= 0 ? `${fmtStage(c.z)} in front of ${front}` : `${fmtStage(-c.z)} behind ${front}`}${Math.abs(c.x) > 50 ? `, ${fmtStage(Math.abs(c.x))} to the ${who}’s ${c.x < 0 ? 'left' : 'right'}` : ''}. The sound of the nearest and farthest ${them} arrives about ${bias.toFixed(0)} dB apart by distance alone; ${one ? `the nearest mouth is ${Math.round(dNearNow / 10)} cm from the mic` : ra ? `the pair’s ${ra}° recording angle takes in ${inside} of ${s.sections.length} sections` : `sound from the outermost ${them} reaches the array’s two sides up to ${dtEdge.toFixed(1)} ms apart`}.${zone ? ` At a suggested starting point: ${zone.label}.` : ' Not at a suggested starting point.'}${blocked ? ` Blocked: it would touch ${blocked}.` : ''}`;
  const zonesDrawn: StageZone[] = zones.map((z) => ({ key: z.id, box: z.box, on: zone?.id === z.id }));
  // group 2: one shared mic shows its distance to the nearest mouth, not its height and front.
  const rigNow: StageRig[] = useMemo(() => [{ key: 'now', id: preset, params, place, mount, ...(one ? { dimTo: soundPoint(nf.near) } : {}) }], [preset, params, c, face, tilt, mount, one, nf.near]); // eslint-disable-line react-hooks/exhaustive-deps
  const pred = lesson.predictions.placement;
  const exRigs: StageRig[] = exRig ? [{ key: 'ex', ...exRig }] : [];
  const steps: MikingStep[] = [
    {
      key: 'watch',
      title: 'Worked example',
      kind: 'WATCH',
      layout: 'rack',
      rack: {
        render: (w, h) => (wk ? <EnsembleStage w={w} h={h} seating={s} view={wk.view} rigs={exRigs} dims detail={!single} lobes={wk.view !== 'plan' || patternFromAbove(exRig?.id)} accessibilityLabel={`A worked example, placed for you: ${worked!.title}. ${wk.title.toLowerCase()}: ${wk.text}`} /> : <Text style={styles.missing}>No worked example here.</Text>),
        badge: 'WORKED EXAMPLE · placed for you · white = height and distance · the corner box = the array’s exact shape',
        bezel: [
          { k: exStep === 0 || exStep === 1 ? '▸ ARRAY' : 'ARRAY', v: exRig ? ARRAYS[exRig.id].short : '—', tint: exStep <= 1 ? '#ffc64d' : undefined, flex: 1 },
          { k: exStep === 2 ? '▸ HEIGHT' : 'HEIGHT', v: fmtM(-exC.y), tint: exStep === 2 ? '#ffc64d' : undefined, flex: 0.9 },
          { k: `${exStep === 3 ? '▸ ' : ''}${exC.z >= 0 ? 'IN FRONT' : 'BEHIND'}`, v: fmtM(Math.abs(exC.z)), tint: exStep === 3 ? '#ffc64d' : undefined, flex: 0.9 },
          { k: exStep >= 4 ? '▸ NEAR / FAR' : 'NEAR / FAR', v: `${exBias.toFixed(0)} dB`, tint: exStep >= 4 ? '#ffc64d' : undefined, flex: 1 },
        ],
        params: [tapsWhenFew({ kind: 'fader', id: 'piece', label: 'PIECE', value: pieces.length > 1 ? exStep / (pieces.length - 1) : 0, onChange: (v) => setExStep(Math.round(v * (pieces.length - 1))), format: () => (wk ? `${wk.title.toLowerCase()}` : ''), formatShort: () => `${exStep + 1}` }, pieces.length, exStep, (i) => `${i + 1} · ${pieces[i].title}`, setExStep)],
        initialParam: 'piece',
      },
      well: (
        <>
          <Landing looking={`Worked example · ${worked?.title ?? ''}`} prompt="Use PIECE to step through this starting point: the array, its height, how far forward it is, its aim and the clearance." />
          {wk ? (
            <Card>
              <Point title={`${exStep + 1} · ${wk.title}`}>{wk.text}</Point>
            </Card>
          ) : null}
          {exStep === pieces.length - 1 ? <Note tone="ok">That is how to read a starting point. Next, start from a setup and move the array yourself.</Note> : null}
          <Body>{exCaps.length === 1 ? 'One mic, on its own stand.' : `${exCaps.length} capsules in this array.`}</Body>
        </>
      ),
    },
    {
      key: 'place',
      title: 'Move the array',
      kind: 'PLACE',
      layout: 'rack',
      rack: {
        render: (w, h) => <EnsembleStage w={w} h={h} seating={s} view={view} rigs={rigNow} zones={zonesDrawn} rings={eqNow ? [eqNow.ring] : []} dims detail={!one} lobes={view !== 'plan' || patternFromAbove(preset)} accessibilityLabel={nowWords} />,
        badge: 'Blue = suggested starting points for the array’s center · amber dot = the array’s center · readouts calculated from the drawing',
        bezel,
        params: params2,
        initialParam: 'move',
      },
      well: (
        <>
          {pred ? <PredictCard p={pred} value={predicted} onPick={setPredicted} /> : null}
          <Landing looking={`${def.name} · ${start ? `started from ${start.role.toLowerCase()}` : ''}`} prompt={`MOVE the array (choose ${axes.slice(0, -1).map((k) => AX[k].label).join(', ')} or ${AX[axes[axes.length - 1]].label}) and let go to rest it, or open ZONE to jump into one. Rest its center in two different blue zones. Watch what the readouts do.`} />
          <NowLine text={nowWords} />
          {seesHeight ? null : <Body>{`From above, height cannot be seen, so there is no UP–DOWN move. The height comes from the START you choose, and each blue zone includes a height: rest the array in a zone and it takes that zone’s height. HEIGHT reads ${fmtM(-c.y)} now.`}</Body>}
          {eqNow ? <Body>{`Equal distance: the players are ${fmtDist(eqNow.near)} to ${fmtDist(eqNow.far)} from the array’s center, a spread of ${fmtDist(eqNow.spread)}. The white dotted ring, seen from above, marks equal distance.`}</Body> : null}
          {blocked ? <Note tone="warn">{`It would touch ${blocked}: ${blockedWords(s)} come first. Move it.`}</Note> : null}
          {zone ? (
            <Card>
              <Point title={`SUGGESTED STARTING POINT · ${zone.label.toUpperCase()}`}>{`${zone.band} ${zone.tendency}`}</Point>
            </Card>
          ) : (
            <Body>{`Not at a suggested starting point. For this seating, the suggested ones are: ${zones.map((z) => z.label).join('; ')}.`}</Body>
          )}
          <Body>{zoneActivityLine([...visited].map((id) => zones.find((z) => z.id === id)?.label ?? id), one ? 'the mic' : 'the array’s center', 'clear of the players')}</Body>
          {predicted != null && visited.size >= 2 && pred ? <Note tone="ok">{pred.after}</Note> : null}
        </>
      ),
    },
    {
      key: 'learn',
      title: 'How the starting points work',
      kind: 'LEARN',
      layout: 'read',
      body: (
        <>
          {E.learnZones.map((t, k) => (
            <Body key={k}>{t}</Body>
          ))}
          <Note tone="warn">{E.safety}</Note>
        </>
      ),
    },
    {
      key: 'check',
      title: 'Check',
      kind: 'CHECK',
      layout: 'read',
      body: <ScenarioList items={lesson.scenarios.filter((q) => q.page === 'placement')} answers={answers} onAnswered={onAnswered} />,
    },
  ];
  return <PageSteps steps={steps} />;
}

/* ═══════════════════ the lesson's page set ═══════════════════ */
type PageFn = (p: PageProps) => ReactNode;
/** Lab 5's pages for a lesson: its own MEET IT, STARTING SETUPS and Placement
 *  Studio; the shared pages for the rest, in the lesson's words. */
export function makeEnsemblePages(spec: HandSpec): Partial<Record<SourcePageId, PageFn>> {
  const base = makeHandPages(spec, () => null) as Partial<Record<SourcePageId, PageFn>>;
  return {
    meet: EnsembleMeet,
    setups: EnsembleSetups,
    microphone: base.microphone,
    placement: EnsemblePlacement,
    context: base.context,
    twoMic: base.twoMic,
    troubleshoot: base.troubleshoot,
    practice: base.practice,
  };
}
/** Steps per page before a page reports (the strip's first count). */
export const ENSEMBLE_STEP_COUNTS = { meet: 5, setups: 3, placement: 4 } as const;

const styles = StyleSheet.create({
  card: { gap: 5, borderLeftWidth: 3, borderLeftColor: colors.amber, paddingLeft: 10 },
  role: { color: colors.amberLabel, fontFamily: fonts.oswaldMedium, fontSize: 11, letterSpacing: 1.4 },
  title: { color: colors.textPrimary, fontFamily: fonts.barlowSemiBold, fontSize: 15, lineHeight: 20 },
  key: { color: colors.amberLabel, fontFamily: fonts.oswaldMedium, fontSize: 11, letterSpacing: 1.1 },
  line: { color: colors.textSecondary, fontFamily: fonts.barlowMedium, fontSize: 13.5, lineHeight: 19 },
  tendency: { color: colors.textPrimary, fontFamily: fonts.barlowMedium, fontSize: 13.5, lineHeight: 19 },
  small: { color: colors.textMuted, fontFamily: fonts.barlowMedium, fontSize: 12.5, lineHeight: 17 },
  missing: { color: colors.textMuted, fontFamily: fonts.barlowRegular, fontSize: 13, padding: 12 },
});
