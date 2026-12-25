/**
 * Module 3 — The mastering room and monitoring system. Room before gear:
 * LEARN (read: acoustics with a room drawing, mains + secondary checks) →
 * LEARN (rack: monitoring level and listening habits — hearing-safe, with
 * the NIOSH daily limit on the bezel) → EXPLORE (rack: build a monitoring
 * path, Sound Systems gear art, three-state verdict) → PRACTICE → REVIEW.
 */
import { useMemo, useState } from 'react';
import { colors } from '../../../../theme/tokens';
import { splColorForDba } from '../../../../features/tools/levelColor';
import { faderParam } from '../MasteringRack';
import { ModuleSteps } from '../steps';
import { Body, Card, KeyTerms, Point, ScenarioDeck, SectionTitle } from '../kit';
import { KEY_TERMS, ROOM_SCENARIOS } from '../masteringContent';
import { PATH_DEVICE_NAMES, checkMonitorPath, dailyLimitLabel, monitoringAdvice, perceivedBalanceShift, type PathDevice } from '../masteringEngine';
import { MONITOR_ASPECT, MonitorLevelStage, PATH_ASPECT, MonitorPathStage, ROOM_FIG_ASPECT, ReadFigure, RoomDiagram } from '../stages';
import { MODEL_BADGE, type ModuleProps } from './shared';

const DEVICES: readonly { key: PathDevice; label: string; short: string; blurb: string }[] = [
  { key: 'daw', label: PATH_DEVICE_NAMES.daw, short: 'DAW', blurb: 'The playback software reads the file. Every chain starts here.' },
  { key: 'dac', label: PATH_DEVICE_NAMES.dac, short: 'DAC', blurb: 'Digital to analog. Many interfaces and some monitor controllers convert internally.' },
  { key: 'monitorCtl', label: PATH_DEVICE_NAMES.monitorCtl, short: 'MON CTL', blurb: 'Source selection and a repeatable, often calibrated, listening level.' },
  { key: 'amp', label: PATH_DEVICE_NAMES.amp, short: 'AMP', blurb: 'Only for PASSIVE loudspeakers. An active monitor already has its own.' },
  { key: 'passive', label: PATH_DEVICE_NAMES.passive, short: 'PASSIVE', blurb: 'Needs a power amplifier before it.' },
  { key: 'active', label: PATH_DEVICE_NAMES.active, short: 'ACTIVE', blurb: 'Amplifiers built in: a line-level feed from the controller is all it takes.' },
];

export function Mod3Room({ onAnswered }: ModuleProps) {
  const [level, setLevel] = useState(83);
  const [chain, setChain] = useState<PathDevice[]>([]);
  const [next, setNext] = useState<PathDevice>('daw');
  const verdict = useMemo(() => checkMonitorPath(chain), [chain]);
  const advice = monitoringAdvice(level);
  const shift = perceivedBalanceShift(level);
  const placed = chain.includes(next);
  // Five slots, six devices: with every slot filled, + CONNECT was a live
  // green key that silently did nothing (`add` refuses a sixth). It says so.
  const full = chain.length >= 5;
  // The selection STAYS on the device just connected (+ CONNECT reads
  // ✓ PLACED): the learner picks the next one. It used to move on to the next
  // unplaced device in list order, and the list is in signal order, so five
  // presses of + CONNECT built the correct chain with no decision made
  // (novice audit G4, 2026-11-14).
  const add = () => setChain((c) => (c.length >= 5 || c.includes(next) ? c : [...c, next]));
  const toneTint = advice.tone === 'sensible' ? colors.green : advice.tone === 'low' ? colors.cyan : advice.tone === 'hot' ? colors.orange : colors.red;

  return (
    <ModuleSteps
      steps={[
        {
          key: 'room', title: 'Room and listening environment', kind: 'LEARN', layout: 'read',
          body: (
            <>
              <Body>Think about the room before the gear. You can only judge the sound that reaches your ears, and the room is the last thing that changes it on the way.</Body>
              <ReadFigure aspect={ROOM_FIG_ASPECT} title="A TREATED ROOM" badge="ILLUSTRATION · one treated room from above, not a measurement" render={(w, h) => <RoomDiagram width={w} height={h} />} />
              <SectionTitle>ROOM DESIGN AND ACOUSTIC CONTROL</SectionTitle>
              <Card>
                <Point title="Room noise">Fans, traffic and air conditioning all add noise. A low noise floor lets you hear quiet details, fades and reverb tails at a moderate level.</Point>
                <Point title="Reflections">Early reflections from nearby surfaces smear the direct sound; treatment at the first-reflection points (the amber pads in the drawing) keeps the stereo image honest.</Point>
                <Point title="Low-frequency behavior">Room modes (bass frequencies that build up or cancel between the walls) and reflections from nearby walls shape the bass you hear at the listening position. The corner traps help control this. Bass is the hardest part to get right, and the one most likely to lead you to a wrong decision about tone.</Point>
                <Point title="Listening position">Symmetrical and away from the walls: the listener sits on the center line, at the third corner of an equilateral triangle with the monitors. A common starting point is about 38% of the way from the front wall to the rear wall, refined by measuring. The drawing puts the listener there. It is drawn to scale: a 5.0 × 4.3 m room with 330 × 400 mm monitors.</Point>
                <Point title="Avoiding misleading coloration">Everything above has ONE goal: to hear the program and not the room, so that the problems you fix are really in the file.</Point>
              </Card>
              <SectionTitle>MAIN MONITORS AND SECONDARY CHECKS</SectionTitle>
              <Card>
                <Point title="Accurate full-range monitoring">The main pair (with a subwoofer if the room allows it) is where decisions are made.</Point>
                <Point title="More than one playback system">A second, smaller pair or a deliberately ordinary speaker tells you how your decisions will sound on other systems.</Point>
                <Point title="Headphones">Headphones are very useful for checking detail, clicks and edits, but they do not replace the main room for stereo image, bass or level.</Point>
              </Card>
            </>
          ),
        },
        {
          key: 'level', title: 'Monitoring level and listening habits', kind: 'LEARN', layout: 'rack',
          rack: {
            render: (w, h) => <MonitorLevelStage width={w} height={h} levelDb={level} />,
            aspect: MONITOR_ASPECT,
            badge: MODEL_BADGE,
            bezel: [
              { k: 'SPL (C)', v: `${Math.round(level)} dB`, tint: splColorForDba(level), flex: 1.1, caption: 'how loud' },
              { k: 'BASS', v: `${shift.bassDb > 0 ? '+' : ''}${shift.bassDb.toFixed(1)} dB`, flex: 1.1, caption: 'bass you hear' },
              { k: 'TREBLE', v: `${shift.trebleDb > 0 ? '+' : ''}${shift.trebleDb.toFixed(1)} dB`, flex: 1.1, caption: 'highs you hear' },
              { k: 'PER DAY', v: dailyLimitLabel(level), tint: toneTint, flex: 1.1, caption: 'safe hours' },
              // ≤ 6 characters: "SENSIBLE" cropped to an ellipsis at 375 wide.
              { k: 'READING', v: advice.tone === 'sensible' ? 'GOOD' : advice.tone === 'low' ? 'QUIET' : advice.tone.toUpperCase(), tint: toneTint, flex: 1.3 },
            ],
            params: [
              faderParam({ id: 'level', label: 'MONITOR', value: level, min: 55, max: 100, step: 1, format: (v) => `${Math.round(v)} dB SPL (C, slow)`, formatShort: (v) => `${Math.round(v)} dB`, onChange: setLevel, home: 83, tint: splColorForDba(level) }),
            ],
            initialParam: 'level',
          },
          well: (
            <>
              <Body>Ride MONITOR. The curve is a model of equal loudness, the way your ear's balance changes with level. As the level drops, the ear's sensitivity to the bass (and a little of the treble) falls away faster than at 1 kHz. The same file sounds thin when you play it quietly and full when you play it loud. The ghost curves are 65, 83 and 95 dB for comparison. If the level changes between two tonal decisions, you may be reacting to the level and not to the tone.</Body>
              <Card tone={advice.tone === 'sensible' ? 'accent' : advice.tone === 'low' ? 'plain' : 'warn'}>
                <Point title={advice.tone === 'sensible' ? 'A sensible level' : advice.tone === 'low' ? 'Quiet' : advice.tone === 'hot' ? 'Hot' : 'Unsafe'}>{advice.note} The PER DAY readout is the NIOSH recommended daily limit: 8 hours at 85 dBA, halving the time for every 3 dB above that. The US legal limit (OSHA) is looser: 90 dBA for 8 hours, halving the time for every 5 dB above that.</Point>
              </Card>
              <Card>
                <Point title="Consistent, sensible monitoring levels">Pick one moderate working level and return to it. Comparisons mean something only when the level is the same each time. A moderate level also keeps fatigue manageable and protects your hearing. Never turn up just to "hear it better".</Point>
                <Point title="Smaller room, lower reference">83 dB SPL (C) is the large-room reference; small rooms commonly sit at 76–80. What matters is one number that you can return to every time in YOUR room.</Point>
                <Point title="Measure, don't guess">Put a calibrated SPL meter (C-weighted, slow) at the listening position. A common calibration — EXAMPLE figures — is pink noise at −20 dBFS RMS from one channel reading about 83 dB SPL C in a large room, lower (76–80) in a small room. Pick the number for your room, write it on the controller, and return to it.</Point>
                <Point title="Headphones hide the level">The room meter cannot measure headphone level, and headphone listening is usually louder than it feels. On headphones, assume that you reach the daily limit sooner, not later.</Point>
                <Point title="Listening fatigue">Your judgment drifts after long or loud listening. Take short breaks in silence, then come back to the same level.</Point>
                <Point title="Hearing safety">The scale on the display follows hearing-safety guidance: the orange band begins where the daily exposure limit is approached. Exposure limits are quoted A-weighted; a C-weighted music reading is a few dB higher, so this scale errs on the safe side. Mastering never needs a level that reads HOT or UNSAFE.</Point>
              </Card>
            </>
          ),
        },
        {
          key: 'path', title: 'Build a monitoring path', kind: 'EXPLORE', layout: 'rack',
          rack: {
            render: (w, h) => <MonitorPathStage width={w} height={h} chain={chain} grade={verdict.grade} reason={verdict.reason} next={placed ? undefined : next} />,
            aspect: PATH_ASPECT,
            size: 'L',
            badge: 'DIAGRAM · real systems vary',
            bezel: [
              { k: 'STAGES', v: `${chain.length} / 5` },
              { k: 'TO ADD', v: DEVICES.find((d) => d.key === next)?.short ?? '—', flex: 1.2, tint: placed || full ? colors.textMuted : colors.amber },
              { k: 'PATH', v: verdict.grade === 'complete' ? 'COMPLETE' : verdict.grade === 'minimal' ? 'MINIMAL' : verdict.grade === 'fail' ? 'CHECK' : 'EMPTY', tint: verdict.grade === 'complete' ? colors.green : verdict.grade === 'empty' ? colors.textMuted : colors.amber, flex: 1.3 },
            ],
            params: [
              {
                kind: 'options', id: 'device', label: 'DEVICE', valueLabel: DEVICES.find((d) => d.key === next)?.short ?? '—',
                options: DEVICES.map((d) => ({ id: d.key, label: chain.includes(d.key) ? `${d.label} ✓ placed` : d.label, blurb: d.blurb })), selectedId: next,
                onSelect: (id) => setNext(id as PathDevice), sticky: false,
              },
              { kind: 'action', id: 'add', label: placed ? '✓ PLACED' : full ? 'SLOTS FULL' : '+ CONNECT', onPress: add, tint: placed || full ? colors.textMuted : colors.green },
              { kind: 'action', id: 'undo', label: '‹ UNDO', onPress: () => setChain((c) => c.slice(0, -1)) },
              { kind: 'action', id: 'clear', label: 'CLEAR', onPress: () => { setChain([]); setNext('daw'); } },
            ],
            initialParam: 'device',
            hideDragTag: true,
          },
          well: (
            <>
              <Body>Choose a DEVICE — it appears faintly at the end of the chain, marked NEXT › — then + CONNECT it. Then choose the next DEVICE yourself. Your job is to find the right order. Build the complete monitoring path: playback software, conversion, monitor control, a power amplifier (if the loudspeakers need one), and then the loudspeakers. Each cable is drawn by what it carries: USB from the computer only into the converter (or a controller with a converter built in), balanced line after conversion, the red-and-black speaker pair from a power amplifier. The display grades the order and the pairing: COMPLETE, WORKS · MINIMAL, or CHECK THE CHAIN.</Body>
              <Card tone={verdict.grade === 'complete' ? 'accent' : 'plain'}>
                {verdict.notes.length ? verdict.notes.map((n) => <Body key={n}>• {n}</Body>) : <Body>Every stage is in order. Now try the other loudspeaker type: a passive pair needs the power amplifier, but an active pair has its amplifiers built in, so adding one is a mistake.</Body>}
              </Card>
              <Card tone="warn">
                <Point title="Power order">Turn amplifiers (or active monitors) on LAST and off FIRST, so everything upstream settles before the speakers are live. Turn the monitor controller down before you switch any power on or off, and before the first play of any unknown file.</Point>
              </Card>
              <Card>
                <Point title="Real systems vary">A monitor controller may contain the converter; an audio interface may do both jobs; active monitors contain their amplifiers; some rooms run a subwoofer and bass management after the controller. The ORDER of the jobs is what stays the same.</Point>
              </Card>
            </>
          ),
        },
        {
          key: 'practice', title: 'Room and monitoring decisions', kind: 'PRACTICE', layout: 'read',
          body: <ScenarioDeck scenarios={ROOM_SCENARIOS} onAnswered={onAnswered} />,
        },
        {
          key: 'review', title: 'Review', kind: 'REVIEW', layout: 'read',
          body: (
            <>
              <SectionTitle>KEY IDEAS</SectionTitle>
              <Card>
                <Body>• The room is the last stage of the monitoring chain and the first thing to get right.</Body>
                <Body>• Make decisions on accurate main monitors, then check them on a second system and headphones.</Body>
                <Body>• Use one moderate, repeatable monitoring level, measured with a meter. It keeps comparisons fair, limits fatigue and protects your hearing.</Body>
                <Body>• The path is a set of jobs in order (playback, conversion, level, amplification, loudspeakers), and real systems vary in how the boxes share them. Turn amps on last and off first.</Body>
              </Card>
              <KeyTerms terms={KEY_TERMS.room} />
            </>
          ),
        },
      ]}
    />
  );
}
