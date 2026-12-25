/**
 * B10 SIDELINE AND POST-EVENT INTERVIEWS — the lesson's own pages
 * (LessonArt.pages), on the broadcast steps (shared/broadcast/
 * broadcastPages.tsx) and the speech-in-sport steps (sportPages.tsx):
 *
 *   sound   → MEET IT's second half: the voice sequence; THE HANDOFF (one
 *             handheld between the reporter and the guest: where it is, who
 *             speaks, the timeline — question, move, pause, answer); EVERY
 *             OPEN MIC (the guest's handheld and the reporter's headset:
 *             who reaches which mic); then the checks.
 *   setting → STARTING SETUPS' tail: WHERE EACH MIC GOES (the guest's mic,
 *             the reporter's, the crowd, the producer's cues and the program
 *             return — what the guest must not hear), then BEFORE ANY MIC.
 * FULLY SILENT; nothing loops (D8).
 */
import type { ReactNode } from 'react';
import type { SourcePageId } from '../../engine/model/types.ts';
import type { PageProps } from '../../pages/pageTypes';
import { makeBroadcastSetting, makeBroadcastSound, useOpenMicStep, useRoutingStep } from '../shared/broadcast/broadcastPages';
import { useHandoffStep } from '../shared/broadcast/sportPages';
import { HeldArmArt } from '../shared/broadcast/SportSpeechArt';
import { aimVec } from '../../engine/geometry/vec.ts';
import type { RoutingPlan } from '../shared/broadcast/routing.ts';
import { B10Scene } from './scene';
import { B10_ZONES } from './model.ts';
import { GUEST, REPORTER, SHOULDER_REP } from './geometry.ts';
import { HeldFront, HeldStatic, heldMicAt } from '../shared/figureV2/heldLive';
import { B10_HELD, V2, flagDrawLen } from './held';

type PageFn = (p: PageProps) => ReactNode;
const zone = (id: string) => B10_ZONES.find((z) => z.id === id)!;
const FLAG_LOOK = { art: 'flagHandheld' as const, r: 25, len: 162 };
/** (figure V2) the flag handheld as drawn (longer at the tail: owner decision (b), held.ts). */
const FLAG_DRAWN = { ...FLAG_LOOK, len: flagDrawLen('bcFlagOmni') ?? FLAG_LOOK.len };
/** The handheld's start at the guest's mouth (the reporter's hand holds it). */
const HAND = zone('b10.hand').start;
/** (figure V2) That handheld in the reporter's hand, for the open-mic step's drawing. */
const HAND_HELD = [heldMicAt('hand', HAND.p, aimVec(HAND.az, HAND.el), FLAG_LOOK.len, FLAG_LOOK.r, SHOULDER_REP, B10_HELD, 'bcFlagOmni')];

function useTools(): ReturnType<typeof useHandoffStep>[] {
  const handoff = useHandoffStep({
    reporter: REPORTER.lip,
    guest: GUEST.lip,
    atGuest: zone('b10.hand').start.p,
    atReporter: zone('b10.reporter').start.p,
    look: FLAG_LOOK,
    shoulder: SHOULDER_REP,
    top: () => <B10Scene view="top" variant="sideline" />,
    box: { u0: -650, u1: 1150, v0: -1150, v1: 520 },
    ...(V2 ? { held: { cfg: B10_HELD, typeId: 'bcFlagOmni', drawLen: flagDrawLen('bcFlagOmni') } } : {}),
    words: {
      looking: 'From above · the reporter and the guest, one handheld between them',
      prompt: 'Move the mic: AT THE GUEST, LEFT BETWEEN THEM, AT THE REPORTER — and change WHO SPEAKS. Then try the TIMING: moved late, moved early.',
      done: 'The mic belongs at the mouth that is speaking, and it gets there BEFORE the answer starts: question, move, a short pause, answer — then back for the next question. Left between two people, the mic hears both of them from too far away, and turning up the gain brings up the crowd too.',
    },
  });
  const mics = useOpenMicStep({
    talkers: [
      { id: 'G', label: 'The guest', mouth: GUEST.lip },
      { id: 'R', label: 'The reporter', mouth: REPORTER.lip },
    ],
    mics: [
      { id: 'mG', label: 'The guest’s handheld', short: 'HANDHELD', owner: 'G', pose: zone('b10.hand').start, pattern: 'cardioid', open: true, look: FLAG_DRAWN },
      { id: 'mR', label: 'The reporter’s headset', short: 'HEADSET', owner: 'R', pose: zone('b10.headset').start, pattern: 'cardioid', open: true, look: { art: 'headsetBoom', r: 11, len: 30 } },
    ],
    presets: [
      { id: 'both', label: 'Both mics open', blurb: 'Either may speak at any moment: both open.', open: ['mG', 'mR'] },
      { id: 'G', label: 'Only the guest’s', blurb: 'The guest answers: the reporter’s headset pulled down.', open: ['mG'] },
      { id: 'R', label: 'Only the reporter’s', blurb: 'The reporter asks: the guest’s mic pulled down.', open: ['mR'] },
    ],
    top: () =>
      V2 ? (
        <HeldStatic cfg={B10_HELD} mics={HAND_HELD}>
          <B10Scene view="top" variant="sideline" />
        </HeldStatic>
      ) : (
        <>
          <B10Scene view="top" variant="sideline" />
          <HeldArmArt view="top" shoulder={SHOULDER_REP} p={HAND.p} aim={aimVec(HAND.az, HAND.el)} len={FLAG_LOOK.len} />
        </>
      ),
    ...(V2
      ? {
          over: () => (
            <HeldStatic cfg={B10_HELD} mics={HAND_HELD}>
              <HeldFront view="top" />
            </HeldStatic>
          ),
        }
      : {}),
    box: { u0: -650, u1: 1150, v0: -1150, v1: 520 },
    words: {
      subject: 'a reporter with a headset and a guest with a handheld',
      looking: 'From above · the reporter’s headset and the guest’s handheld · rays from the one speaking',
      prompt: 'Choose WHO SPEAKS, then which mics are OPEN. Read how much of each voice reaches the other mic.',
      done: 'Each voice also reaches the other mic — later and quieter. Two open mics hear more crowd than one: keep the unused one down. And never leave a body mic and a handheld open on the same person by accident: the two copies cancel each other at some frequencies, and the voice sounds hollow.',
    },
  });
  return [handoff, mics];
}

const B10Sound = makeBroadcastSound({
  v2: V2,
  // (the cut-away: the talker at frame V's lips — the guest)
  who: 'talker.guest',
  useTools: () => useTools(),
  highs: 'The voice’s highest frequencies mostly go straight out from the mouth: an out-of-breath guest who turns to the camera, or away, drifts off the handheld’s axis and sounds duller, so the reporter follows the mouth with the mic. The pictures do not show how the highest frequencies spread.',
  silentNote: 'This lab never plays a sound and draws no frequency curve for a voice: how a real interview sounds depends on the voices, the mic, the wind and the stadium. The pictures show where the sound comes from and where it goes.',
});

const PLAN: RoutingPlan = {
  sources: [
    { id: 'guest', label: 'The guest’s handheld', short: 'GUEST', kind: 'mic', level: 'mic' },
    { id: 'rep', label: 'The reporter’s headset mic', short: 'REPORTER', kind: 'mic', level: 'mic' },
    { id: 'crowd', label: 'The crowd mics', short: 'CROWD', kind: 'ambience', level: 'mic' },
    { id: 'ret', label: 'The program return', short: 'RETURN', kind: 'playback', level: 'line' },
    { id: 'prod', label: 'The producer’s cues', short: 'PRODUCER', kind: 'talkback', level: 'mic' },
  ],
  dests: ['program', 'recorder', 'ifb', 'monitor'],
  sends: {
    guest: ['program', 'recorder'],
    rep: ['program', 'recorder'],
    crowd: ['program', 'recorder'],
    ret: ['ifb'],
    prod: ['ifb'],
  },
  openMics: ['guest', 'rep'],
  needs: { program: ['guest', 'rep', 'crowd'], recorder: ['guest', 'rep'] },
};

const B10Setting = makeBroadcastSetting({
  useRouting: () =>
    useRoutingStep({
      plan: PLAN,
      looks: { guest: FLAG_LOOK, rep: { art: 'headsetBoom', r: 20, len: 55 }, crowd: { art: 'shotgun', r: 9.5, len: 250 }, ret: 'player', prod: 'talkback' },
      switches: [
        {
          id: 'heard',
          label: 'RETURN TO',
          options: [
            { id: 'ear', label: 'Earpiece', blurb: 'The program return goes to the reporter’s earpiece only.', sends: { ret: ['ifb'] } },
            { id: 'speaker', label: 'Speaker', blurb: 'The program return plays on a small loudspeaker beside the interview.', sends: { ret: ['monitor'] } },
          ],
        },
        {
          id: 'crowd',
          label: 'CROWD',
          options: [
            { id: 'own', label: 'Separate', blurb: 'The crowd mics go into the program on their own channel.', sends: { crowd: ['program', 'recorder'] } },
            { id: 'none', label: 'Not routed', blurb: 'No crowd mics: only what the interview mics happen to hear.', sends: { crowd: [] } },
          ],
        },
        {
          id: 'cue',
          label: 'CUES',
          options: [
            { id: 'ifb', label: 'Earpiece', blurb: 'The producer’s cues go to the reporter’s earpiece only.', sends: { prod: ['ifb'] } },
            { id: 'air', label: 'On air', blurb: 'The producer’s cues end up in the program.', sends: { prod: ['ifb', 'program'] } },
          ],
        },
      ],
      words: {
        looking: 'A signal-flow drawing · the interview mics, the crowd, the return and the cues',
        prompt: 'TRACE each source. Then send the RETURN to a loudspeaker, take the CROWD off, put the CUES on air — and read what goes wrong.',
        done: 'The guest and the reporter reach the actual program on their own channels, and so does the crowd. The return and the cues go only to the reporter’s earpiece, so the guest hears no delayed copy of the program. That is a clean plan.',
      },
      points: [
        { title: 'CHECK THE DESTINATION', text: 'Verify the speech channel at the actual program or stream, not only on a camera meter. The reporter’s cues and return are separate from the program.' },
        { title: 'RADIO', text: 'The event’s radio coordinator assigns the frequencies. Walk the approved route and the interview marks listening for dropouts; keep a tested cabled mic or another channel as the fallback.' },
      ],
    }),
});

export const B10_PAGES: Partial<Record<SourcePageId, PageFn>> = { sound: B10Sound, setting: B10Setting };
/** MEET IT's sound part: the sequence, two tools, the checks; STARTING
 *  SETUPS' tail: routing + before any mic. */
export const B10_STEP_COUNTS: Partial<Record<SourcePageId, number>> = { sound: 4, setting: 2 };
