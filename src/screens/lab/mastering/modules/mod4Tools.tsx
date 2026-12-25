/**
 * Module 4 — Mastering equipment and tools, grouped by the decisions they
 * help make. LEARN (read: the groups) → EXPLORE (rack: the tool shelf —
 * every group draws its own display and AMOUNT changes the picture) → LEARN
 * (read: analog and digital) → PRACTICE (choose a tool for the job) → REVIEW.
 */
import { useMemo, useState } from 'react';
import { faderParam, flipFader } from '../MasteringRack';
import { ModuleSteps } from '../steps';
import { Body, Card, KeyTerms, Point, ScenarioDeck, SectionTitle } from '../kit';
import { KEY_TERMS, TOOL_GROUPS, TOOL_SCENARIOS } from '../masteringContent';
import { loudnessHistory, overview, shiftHistory, type LoudnessHistory, type Overview } from '../masteringEngine';
import { TOOL_ASPECT, ToolStage, dynamicsLawDb, meterGainDb, widthCorrelation, type ToolView } from '../stages';
import { programme, programmeIfRendered, useDrawProgramme } from '../useMasterPlayback';
import { METER_BADGE, MODEL_BADGE, type ModuleProps } from './shared';

/** ONE short-name table for the key, the bezel and the tray (cognitive
 *  review 2026-10-01, finding 14). */
const TOOL_SHORT: Record<ToolView, string> = {
  playback: 'EDITING', monitor: 'MONITORS', eq: 'EQ', dyn: 'DYNAMICS', stereo: 'STEREO', meters: 'METERS', analog: 'ANALOG',
};
const AMOUNT_LABEL: Record<ToolView, string> = {
  playback: 'FADE', monitor: 'LEVEL', eq: 'TILT', dyn: 'RATIO', stereo: 'WIDTH', meters: 'LEVEL', analog: 'COLOR',
};

/** The AMOUNT readout. A tilt is ± the same number at the two ends. */
function amountText(view: ToolView, a: number): string {
  switch (view) {
    case 'eq': return `±${Math.abs(a * 3).toFixed(1)} dB ${a > 0 ? 'brighter' : a < 0 ? 'warmer' : 'flat'}`;
    case 'analog': return `${a > 0 ? '+' : a < 0 ? '−' : ''}${Math.abs(a * 3).toFixed(1)} dB ${a > 0 ? 'fuller' : a < 0 ? 'leaner' : 'flat'}`;
    case 'dyn': return `${(1 + Math.max(0, a) * 19).toFixed(1)} : 1`;
    case 'stereo': return `×${(Math.max(0, a) * 2).toFixed(2)}`;
    case 'meters': { const g = meterGainDb(a); return `${g > 0 ? '+' : ''}${g.toFixed(1)} dB gain`; }
    case 'monitor': return `${Math.round(70 + Math.max(0, a) * 20)} dB SPL (C)`;
    default: return `${(Math.max(0, a) * 4).toFixed(1)} s`;
  }
}

/** A second readout only where it adds a number the AMOUNT cell lacks. */
function secondReadout(view: ToolView, a: number, loud: LoudnessHistory | null): { k: string; v: string; caption?: string } | null {
  switch (view) {
    case 'dyn': return { k: 'OUT AT 0 IN', v: `${dynamicsLawDb(0, -12, 1 + Math.max(0, a) * 19).toFixed(1)} dB`, caption: 'output level' };
    case 'stereo': return { k: 'CORRELATION', v: widthCorrelation(Math.max(0, a) * 2).toFixed(2), caption: 'mono safety' };
    case 'meters': return { k: 'LUFS (I)', v: loud ? shiftHistory(loud, meterGainDb(a)).integrated.toFixed(1) : '—', caption: 'how loud' };
    default: return null;
  }
}

export function Mod4Tools({ onAnswered }: ModuleProps) {
  const [view, setView] = useState<ToolView>('eq');
  const [amount, setAmount] = useState(0.5);
  // The programme's picture: free if a LISTEN page already rendered it;
  // otherwise DRAW MIX renders it on request (no audio, no gate) — a tool
  // shelf must never pay for a 10 s render at mount.
  const [ov, setOv] = useState<Overview | null>(() => {
    const p = programmeIfRendered();
    return p ? overview(p, 120) : null;
  });
  const draw = useDrawProgramme(() => setOv(overview(programme(), 120)));
  const group = TOOL_GROUPS.find((g) => g.id === view) ?? TOOL_GROUPS[2];
  // Bipolar amounts for the EQ views; 0..1 for the rest.
  const bipolar = view === 'eq' || view === 'analog';
  const a = bipolar ? amount : Math.max(0, amount);
  // The METERS view's loudness meter: measured ONCE from the rendered
  // programme (K-weighted short-term + integrated, 4× true peak); the LEVEL
  // fader then shifts every number by its gain (shiftHistory).
  const loud = useMemo(() => (view === 'meters' && ov ? loudnessHistory(programme(), 60) : null), [view, ov]);
  const second = secondReadout(view, a, loud);
  const needsProgramme = (view === 'playback' || view === 'meters') && !ov;

  return (
    <ModuleSteps
      steps={[
        {
          key: 'groups', title: 'Tools by the decision they serve', kind: 'LEARN', layout: 'read',
          body: (
            <>
              <Body>There is no required chain. Order and equipment vary by engineer, by room and by project; what stays constant is the set of DECISIONS you make in a mastering session. The tools below are grouped by those decisions.</Body>
              {TOOL_GROUPS.map((g) => (
                <Card key={g.id}>
                  <Point title={`${g.title} — ${g.decision}`}>{g.items.join(' · ')}</Point>
                </Card>
              ))}
            </>
          ),
        },
        {
          key: 'shelf', title: 'The tool shelf', kind: 'EXPLORE', layout: 'rack',
          rack: {
            render: (w, h) => <ToolStage width={w} height={h} view={view} amount={a} ov={ov} loud={loud} />,
            aspect: TOOL_ASPECT,
            size: 'L',
            // The METERS view reads the rendered mix; every other view is a model.
            badge: view === 'meters' && ov ? METER_BADGE : MODEL_BADGE,
            bezel: [
              { k: 'TOOL', v: TOOL_SHORT[view], flex: 1.1 },
              { k: AMOUNT_LABEL[view], v: amountText(view, a), flex: 1.5 },
              ...(second ? [{ k: second.k, v: second.v, flex: 1.2, caption: second.caption }] : []),
            ],
            params: [
              faderParam({ id: 'amount', label: AMOUNT_LABEL[view], value: amount, min: bipolar ? -1 : 0, max: 1, step: 0.01, format: (v) => amountText(view, v), onChange: setAmount, home: bipolar ? 0 : undefined }),
              flipFader({ id: 'tool', label: 'TOOL', items: TOOL_GROUPS, selectedId: view, onSelect: (id) => { setView(id as ToolView); setAmount(0.5); }, name: (g) => g.title, short: (g) => TOOL_SHORT[g.id as ToolView] ?? g.title.split(' ')[0].toUpperCase(), blurb: (g) => g.decision, title: 'TOOL GROUP', sticky: true }),
              ...(needsProgramme ? [{ kind: 'action' as const, id: 'draw', label: draw.drawing ? '… DRAWING' : '▶ DRAW MIX', onPress: draw.draw }] : []),
            ],
            initialParam: 'amount',
          },
          well: (
            <>
              <Body>Pick a TOOL group, then ride {AMOUNT_LABEL[view]}: every group draws the display a mastering engineer actually looks at for that decision, and the control changes the picture. The groups are not a chain, so you can open them in any order.</Body>
              {needsProgramme ? (
                <Card tone="accent">
                  <Point title="This view draws the program">Press ▶ DRAW MIX in the dock: the lab renders the client's mix once (no sound, nothing plays) and the EDITING and METERS views fill in.</Point>
                </Card>
              ) : null}
              <Card tone="accent">
                <Point title={group.title}>{group.decision}. {group.items.join(' · ')}.</Point>
              </Card>
              <Card>
                <Point title="EQ">Broad tonal shaping (shelves, tilt) and problem correction (narrow). Compare at matched level, because a shelf changes loudness as well as tone.</Point>
                <Point title="Dynamics">Compression for density and shape, limiting for a peak ceiling, and other dynamics tools when the job needs them. The curve on the display is static, so it cannot show attack or release; it is drawn with a hard knee.</Point>
                <Point title="Stereo">Width or channel balance — always with a mono-compatibility check, because sound that is only in the sides disappears when left and right are summed to mono.</Point>
                <Point title="Meters">Peak and true-peak, loudness (the BS.1770 family), phase correlation, spectrum. They verify a decision made by listening; they do not make it. The meter on the display reads the client's mix through LEVEL (a plain gain): short-term and integrated loudness and true peak are measured from the render, and a true peak over the −1 dBTP line turns red.</Point>
              </Card>
            </>
          ),
        },
        {
          key: 'analog', title: 'Analog and digital', kind: 'LEARN', layout: 'read',
          body: (
            <>
              <SectionTitle>ANALOG EQUIPMENT (OPTIONAL)</SectionTitle>
              <Card>
                <Point title="What it is">Analog EQs, compressors, converters and routing that you can add to a digital session.</Point>
                <Point title="What it is not">It is not a requirement or a mark of quality. Some excellent masters are made entirely in software, and some entirely on analog gear.</Point>
                <Point title="How to compare honestly">The same way as everything else: the same goal, matched level, a bypass, a second system. Neither analog nor digital is superior; they are different tools with different strengths, such as recall, precision, workflow and color.</Point>
              </Card>
            </>
          ),
        },
        {
          key: 'practice', title: 'Choose a tool for the job', kind: 'PRACTICE', layout: 'read',
          body: (
            <ScenarioDeck scenarios={TOOL_SCENARIOS} keepOrder compact onAnswered={onAnswered} intro="Each card gives you a listening goal. Choose the tool, or the next CHECK, that might help. A real session has no preset answers, so the feedback is about listening and checking." />
          ),
        },
        {
          key: 'review', title: 'Review', kind: 'REVIEW', layout: 'read',
          body: (
            <>
              <SectionTitle>KEY IDEAS</SectionTitle>
              <Card>
                <Body>• Tools are grouped by decision: editing, monitors, EQ, dynamics, stereo, meters, optional analog.</Body>
                <Body>• No required chain. Choose by the goal; confirm by listening at matched level; verify with a meter.</Body>
                <Body>• Most engineers check mono every time they change width.</Body>
              </Card>
              <KeyTerms terms={KEY_TERMS.tools} />
            </>
          ),
        },
      ]}
    />
  );
}
