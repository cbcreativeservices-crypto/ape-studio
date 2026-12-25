/**
 * C12 CLAVINET — the lesson's own pages (LessonArt.pages) and its LessonArt.
 *
 *   sound    the shared string page (PStringSound): one key and its string
 *            cut open (tangent, anvil, yarn, pickups), the ideal string's
 *            shapes read at the PICKUP (it hears them; it does not drive
 *            them), and "where it leaves" as the SIGNAL PATH — direct, miked,
 *            or both.
 *   setting  the shared stage plan (PStagePlan): the amp behind the
 *            keyboardist, the clavinet and the pedals from above; a stage
 *            (the keyboardist's wedge, the band's monitor, the band, the PA)
 *            or a studio (a DI box, a room mic).
 * Positions on the plan are ILLUSTRATIVE (a typical layout).
 */
import { Group, Path, Skia } from '@shopify/react-native-skia';
import type { LessonArt } from '../../engine/scene/sceneTypes.ts';
import type { VariantId } from '../../engine/model/types.ts';
import { makeStringSoundPage, type RadiateOption } from '../shared/strings/PStringSound';
import { makeStagePage } from '../shared/strings/PStagePlan';
import { ampBox } from './ampSpec.ts';
import { CLAV_AUDIENCE, CLAV_NEAR, CLAV_PEDALS, CLAV_ROOM, CLAV_SPOTS, CLAV_WIDE, CLAV_WIDE_STAGE, clavCue, clavOwnFoots, clavPlanFoots } from './planModel.ts';
import { unionRect } from '../shared/planFoot.ts';
import { AmpTop, CLAV_BASE_ART, ClavinetPlan } from './art';
import { ClavinetPath, ClavinetSequence } from './soundArt';
import { figureV2On } from '../shared/figureV2/figureV2Config';

/** (cast figures 2026-11-26) the keyboardist on the stage plan in the approved look: Mei of the cast
 *  ('plan.clavinet', ClavinetPlan's default), where the old oval-and-head marker was. */
const V2 = figureV2On('sidePlayers');

const OPTS: readonly RadiateOption[] = [
  { id: 'mic', label: 'MIC THE AMP', blurb: 'The chain through the speaker.', card: { title: 'THROUGH THE AMP AND A MIC', text: 'Clavinet → pedals → amp → speaker → mic → console. The mic never hears the strings or the pickups: it hears the speaker, which turns the signal back into sound. That sound includes the amp, the cabinet and the room.' } },
  { id: 'post', label: 'DI AFTER PEDALS', blurb: 'A direct signal with the effects.', card: { title: 'DIRECT, AFTER THE PEDALS', text: 'A DI taken after the pedals keeps the effects the player hears, without the amp, the speaker or the room. Label it “post”: it is not interchangeable with a direct signal before the pedals.' } },
  { id: 'pre', label: 'DI BEFORE PEDALS', blurb: 'A clean direct signal.', card: { title: 'DIRECT, BEFORE THE PEDALS', text: 'A DI before the pedals gives the clean clavinet. You can process it later, or re-amp it (play it back through an amp and mic that amp). But this track does not capture the sound the player was hearing. Label it “pre”.' } },
  { id: 'both', label: 'DI + MIC', blurb: 'Both paths, kept separate.', card: { title: 'BOTH PATHS, SIDE BY SIDE', text: 'A direct track and the amp mic together: the direct signal’s precision plus the cabinet’s character. The mic’s signal arrives later — align the two in mono before keeping both.' } },
];

const SOUND = makeStringSoundPage({
  seqTitle: 'Key to signal',
  subject: 'One key of the clavinet and its string, cut open: the key, the tangent, the anvil, the yarn, the pickups and the bridge',
  looking: { combo: 'Side view · one key and its string, cut open', cab: 'Side view · one key and its string, cut open' },
  cells: [
    { k: 'KEY', at: ['DOWN', 'DOWN', 'DOWN', 'DOWN', 'UP'], flex: 0.9 },
    { k: 'TANGENT', at: ['PRESSES', 'ON ANVIL', 'HOLDS', 'HOLDS', 'LIFTS'], flex: 1.1 },
    { k: 'STRING', at: ['STILL', 'PRESSED', 'RINGS', 'RINGS', 'MUTED'], flex: 1 },
    { k: 'OUTPUT', at: ['—', '—', 'SIGNAL', 'TO THE AMP', '—'], flex: 1.2 },
  ],
  badge: 'The order of events, not their speed · one string, not to scale · motion drawn much larger · silent',
  reveal: 'The string moves almost no air: the PICKUPS turn its motion into a small voltage, and only a speaker turns that back into sound a mic can hear.',
  after: 'Release the key and the tangent lifts off the string. The part of the string wound with yarn then mutes the whole string at once. That is why a clavinet sounds so short and percussive.',
  shapes: {
    word: 'PICKUP',
    phrase: 'the pickup',
    role: 'sense',
    points: [
      { id: 'near', label: 'NEAR THE BRIDGE', frac: 0.06, blurb: 'Close to the bridge end, where one of the clavinet’s pickups sits: it hears almost every shape — a bright, biting signal.' },
      { id: 'tenth', label: 'A TENTH ALONG', frac: 0.1, blurb: 'A little farther along the string.' },
      { id: 'quarter', label: 'A QUARTER ALONG', frac: 0.25, blurb: 'A quarter of the way along — for comparison: shape 4 has a still point here.' },
    ],
    defaultPoint: 'near',
    ends: { left: 'BRIDGE', right: 'ANVIL', tone: 'clav' },
    subject: 'One of the clavinet’s strings',
    notes: [
      'The tangent presses the string at the very end of its sounding length — at the anvil — so it sets almost every shape going. What reaches the amp depends on where the PICKUP sits: a pickup hears a shape only as much as the string moves under it. When it sits at a still point of a shape, it hears nothing of that shape.',
      'The clavinet’s pickups and the switches that choose between them work this way: part of the tone is set here, before any amp or mic. Write the switch settings down with the mic position.',
    ],
  },
  radiate: {
    title: 'Where the signal goes',
    key: 'PATH',
    options: () => OPTS,
    defaultOption: () => 'mic',
    Component: ClavinetPath,
    badge: 'A signal path, not a picture of the stage · nothing here plays a sound',
    looking: () => 'The clavinet’s signal path',
    prompt: 'Switch PATH and watch what each capture includes. Which one hears the amp and the room?',
    bezel: (_v, o) => [
      { k: 'CAPTURES', v: o === 'mic' ? 'AMP AND ROOM' : o === 'post' ? 'WITH EFFECTS' : o === 'pre' ? 'DRY CLAVINET' : 'BOTH', flex: 1.3 },
      { k: 'MIC', v: o === 'mic' || o === 'both' ? 'YES' : 'NONE', flex: 0.7 },
      { k: 'CHECK', v: o === 'mic' ? 'POSITION' : o === 'both' ? 'MONO + TIMING' : 'LABEL PRE/POST', flex: 1.2 },
    ],
  },
  silentNote: 'This lab never plays a sound and draws no frequency curve for the clavinet: how a real one sounds depends on the instrument, its switches, the pedals, the amp, the speaker and the room. The pictures show where the sound is made and where it can be captured.',
});

/* ── the stage plan (frame C from above: u = x toward the audience, v = z).
 *  The layout is pure (planModel.ts): the overlap test reads the same
 *  numbers. ── */

let ringCache: Record<string, ReturnType<typeof Skia.Path.Make>> = {};
function ownRing(v: VariantId) {
  const b = ampBox(v === 'cab' ? 'cab' : 'combo');
  let p = ringCache[b.kind];
  if (!p) {
    p = Skia.Path.Make();
    p.addRRect(Skia.RRectXY(Skia.XYWHRect(b.x0 - 40, b.z0 - 40, b.x1 - b.x0 + 80, b.z1 - b.z0 + 80), 40, 40));
    ringCache = { ...ringCache, [b.kind]: p };
  }
  return p;
}

function OwnPlan({ variant, lit }: { variant: VariantId; lit: boolean }) {
  return (
    <Group>
      <ClavinetPlan dim={0.9} v2={V2} />
      <AmpTop variant={variant} />
      {lit ? <Path path={ownRing(variant)} style="stroke" strokeWidth={22} color="#ffc64d" /> : null}
    </Group>
  );
}

const SETTING = makeStagePage({
  Own: OwnPlan,
  ownItem: 'amp',
  ownHit: (v, u, w) => {
    const b = ampBox(v === 'cab' ? 'cab' : 'combo');
    return u >= b.x0 - 40 && u <= b.x1 + 40 && w >= b.z0 - 40 && w <= b.z1 + 40;
  },
  near: () => CLAV_NEAR,
  wide: () => CLAV_WIDE,
  wideStage: () => CLAV_WIDE_STAGE,
  spots: () => CLAV_SPOTS,
  foots: clavPlanFoots,
  cue: clavCue,
  room: () => CLAV_ROOM,
  named: (v, item) => (item === 'pedals' ? CLAV_PEDALS : item === 'clav' ? unionRect(clavOwnFoots(v).filter((f) => f.group === 'keys' && f.id !== 'pedals')) : null),
  nearBadge: 'From above · a typical layout · the amp behind the keyboardist, the audience to the right',
  audience: () => CLAV_AUDIENCE,
  nearLooking: 'Plan · the amp, the clavinet and the keyboardist from above',
  hearing: 'Protect your hearing: an amp turned up for the stage is loud right where a close mic and your ears go, and so are the soundcheck and the monitors. NIOSH advises no more than 85 dBA averaged over 8 hours a day, halving the time for every 3 dB above that; the US legal limit (OSHA) is 90 dBA for 8 hours, halving the time for every 5 dB above that. These are limits for PEOPLE, measured where a person listens — they have nothing to do with a microphone’s maximum SPL rating. Keep levels and repetitions down, and use hearing protection.',
});

export const CLAV_ART: LessonArt = {
  ...CLAV_BASE_ART,
  // A close amp mic sits on the speaker's axis at the grille, where DUST CAP
  // and GRILLE are written: the words step back while a mic is under them
  // (lab art fix 2026-10-16: DUST CAP printed on the mic).
  labelsYieldToMic: true,
  StrikeSequence: ClavinetSequence,
  pages: { sound: SOUND, setting: SETTING },
};
