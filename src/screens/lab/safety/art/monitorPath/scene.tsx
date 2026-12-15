/**
 * Lesson 3 drawing — HOW IT LOOKS: the monitor console page (Skia) with its
 * words over it and the KEY in the same frame. The status tags and the
 * relative meter show the state the set-up has reached (geometry.monitorStatus,
 * each tag driven by its own card's right answer); they change only when an
 * answer does — no motion, no flashing, no sound. The FEEDBACK FAULT marker is
 * drawn LIT, steady, while the spike card is the card in hand (`faultLit`,
 * owner answer A5, 2026-12-15), and unlit on every other card.
 */
import { Group, Path, vec } from '@shopify/react-native-skia';
import { Card, Led, Plate } from '../../../grounding/art/sharedB/finish';
import { SA_INK } from '../sharedA/ink';
import { ArrowHead, Block, PersonMark, ZoneAnchors } from '../sharedA/parts';
import { Console, StageDeck } from '../sharedA/objects';
import { Earphones, IemPack, IemTransmitter, LampLens, LedMeter, SpeakerOnStandTop } from '../sharedA/gear';
import { FigLabels, FigureCanvas, type FigLabel } from '../../../grounding/pages/DecisionCards';
import { FigWords } from '../figureWords';
import {
  AMP, AUDIENCE, BOX, CONSOLE, FAULT, FAULT_INK, KEY_SWATCHES, LABELS, LISTENER, METER, METER_SEGS, PANEL_A, PANEL_B, QUIET, SPEAKERS, SPEAKER_ZONES, STAGE_EDGE, TAGS, TAG_IDS, TAG_NAMES, ZONES,
  monitorStatus, type MonitorRight, type MonitorStatus,
} from './geometry';

const SEG_COLOR = (i: number) => (i < 3 ? SA_INK.ok : i < 6 ? SA_INK.warn : SA_INK.stop);

function Drawing({ s, faultLit }: { s: MonitorStatus; faultLit: boolean }) {
  return (
    <Group>
      <Plate x={PANEL_A.x} y={PANEL_A.y} w={PANEL_A.w} h={PANEL_A.h} r={6} fill="#0f1116" edge="#2a2d35" />
      <Plate x={PANEL_B.x} y={PANEL_B.y} w={PANEL_B.w} h={PANEL_B.h} r={6} fill="#0f1116" edge="#2a2d35" />
      {/* the monitor path: console → IEM transmitter → the listener's pack and earphones */}
      <Console b={CONSOLE} plateY={12} />
      <IemTransmitter b={AMP} />
      <Block b={LISTENER} fill="#1a1422" stroke={SA_INK.performer} r={4} />
      <IemPack x={LISTENER.x + 6} y={LISTENER.y + 9} h={26} />
      <Earphones x={LISTENER.x + LISTENER.w - 11} y={LISTENER.y + 12} x0={LISTENER.x + 12} y0={LISTENER.y + 35} />
      {[CONSOLE.x + CONSOLE.w, AMP.x + AMP.w].map((x0, i) => {
        const x1 = (i ? LISTENER.x : AMP.x) - 2;
        return (
          <Group key={x0}>
            <Path path={`M${x0 + 1} 51.2 H${x1 - 4}`} style="stroke" strokeWidth={3.2} color="rgba(0,0,0,0.5)" />
            <Path path={`M${x0 + 1} 50 H${x1 - 4}`} style="stroke" strokeWidth={2.4} color="#5bb0ff" />
            <Path path={`M${x0 + 1} 49.4 H${x1 - 4}`} style="stroke" strokeWidth={0.5} color="rgba(220,236,255,0.7)" />
            <ArrowHead x={x1 + 1} y={50} dx={1} dy={0} color="#5bb0ff" />
          </Group>
        );
      })}
      {/* the relative output meter, in its bezel */}
      <LedMeter b={METER} n={METER_SEGS} lit={s.meter} colorOf={SEG_COLOR} />
      {/* the feedback fault lamp: lit and steady on the spike card, unlit on every other (A5) */}
      <LampLens b={FAULT} color={SA_INK.stop} on={faultLit} />
      {/* the status tags: each a printed plate with its status lamp */}
      {TAG_IDS.map((id) => {
        const b = TAGS[id];
        const c = s.tags[id].ok ? SA_INK.ok : SA_INK.warn;
        return (
          <Group key={id}>
            <Card x={b.x} y={b.y} w={b.w} h={b.h} r={4} fill="#101318" edge={s.tags[id].ok ? 'rgba(91,255,133,0.6)' : 'rgba(255,179,71,0.75)'} width={1.2} />
            <Led x={b.x + b.w - 8} y={b.y + 8} r={1.6} color={c} />
          </Group>
        );
      })}
      {/* the audience panel: the stage lip, the speakers on their stands aimed into their zones */}
      <StageDeck b={STAGE_EDGE} seam={48} r={2} lip={false} />
      {SPEAKER_ZONES.map((z, i) => (
        <Block key={i} b={z} fill={SA_INK.stopFill} stroke={SA_INK.stop} r={3} dash />
      ))}
      {SPEAKERS.map((b, i) => (
        <Group key={i} origin={vec(b.x + b.w / 2, b.y + b.h / 2)} transform={[{ rotate: ((i ? 1 : -1) * Math.PI) / 5 }]}>
          <SpeakerOnStandTop b={b} />
        </Group>
      ))}
      <Block b={QUIET} fill="rgba(91,255,133,0.1)" stroke={SA_INK.ok} r={4} dash />
      {AUDIENCE.map((p, i) => (
        <PersonMark key={i} x={p.x} y={p.y} color={SA_INK.public} />
      ))}
    </Group>
  );
}

/** The words that follow the state: the status head, the meter word, each tag. */
function stateLabels(s: MonitorStatus): FigLabel[] {
  const out: FigLabel[] = [
    { x: 344, y: 92, text: s.head, fs: 9, color: SA_INK.title, align: 'right', w: 110 },
    { x: METER.x + METER.w + 4, y: METER.y - 1, text: s.meterWord, fs: 9, color: s.meter > 5 ? SA_INK.stop : SA_INK.text, align: 'left', w: 34, face: 'bold' },
  ];
  for (const id of TAG_IDS) {
    const b = TAGS[id];
    out.push({ x: b.x + 6, y: b.y + 2, text: TAG_NAMES[id], fs: 9, color: SA_INK.muted, align: 'left', w: b.w - 10 });
    out.push({ x: b.x + 6, y: b.y + 14, text: s.tags[id].text, fs: 9.5, color: s.tags[id].ok ? SA_INK.ok : SA_INK.warn, align: 'left', w: b.w - 10, face: 'bold' });
  }
  return out;
}

/** The printed words; the FEEDBACK FAULT legend turns dark and bold on its lit lens. */
function fixedLabels(faultLit: boolean): readonly FigLabel[] {
  return faultLit ? LABELS.map((l) => (l.text === 'FEEDBACK FAULT' ? { ...l, color: FAULT_INK.lit, face: 'bold' as const } : l)) : LABELS;
}

export function MonitorPathFigure({ keyItems, a11yLabel, right, faultLit }: { keyItems: readonly string[]; a11yLabel: string; right: MonitorRight; faultLit: boolean }) {
  const s = monitorStatus(right);
  return (
    <FigureCanvas
      box={BOX}
      figureAnchor="sa.03.path"
      keyAnchor="sa.03.key"
      keyItems={keyItems}
      swatches={KEY_SWATCHES}
      a11yLabel={`${a11yLabel} ${s.head}: ${TAG_IDS.map((id) => `${TAG_NAMES[id]} ${s.tags[id].text}`).join(', ')}; output ${s.meterWord}; FEEDBACK FAULT marker ${faultLit ? 'lit' : 'unlit'}.`}
      draw={() => <Drawing s={s} faultLit={faultLit} />}
      overlay={(k) => (
        <>
          <ZoneAnchors zones={ZONES} k={k} />
          <FigWords>
            <FigLabels labels={fixedLabels(faultLit)} k={k} />
            <FigLabels labels={stateLabels(s)} k={k} />
          </FigWords>
        </>
      )}
    />
  );
}
