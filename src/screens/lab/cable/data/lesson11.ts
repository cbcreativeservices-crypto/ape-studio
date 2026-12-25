/**
 * lesson11 data — "Final System Challenge" (owner spec 2026-08-15 §5.11).
 * Two complete routing challenges: SHOW A (small live show) and STUDIO B
 * (small recording studio). Pure data, zero React.
 *
 * SAFETY-CRITICAL CONTENT: every factual claim below is derived from the
 * VERIFIED connector records (data/connectors.*.ts) or from owner-ratified
 * lesson01 data — nothing new-authored. Wrong-pick feedback follows the owner
 * feedback spec: what was selected, why it fails, the category mismatch, the
 * correct choice, and the honest consequence class (never a bare "incorrect").
 * Consequences are technically proportionate — never dramatized (§5.4).
 */
import type { CarriedType } from '../cableTypes';
import { CHALLENGE_A_UNIT, CHALLENGE_B_UNIT } from '../cableTypes';
import { carriedLabel } from './lesson01';

// ─────────────────────────────────────────────────────────────────────────────
// Shared shapes

/** Honest consequence classes (owner spec §5.4/§5.11). */
export type ConsequenceClass = 'no_signal' | 'noise' | 'unreliable' | 'equipment_risk' | 'danger';

export const CONSEQUENCE_LABEL: Record<ConsequenceClass, string> = {
  no_signal: 'no signal',
  noise: 'noise / degraded signal',
  unreliable: 'unreliable connection',
  equipment_risk: 'equipment risk',
  danger: 'electrical danger',
};

/** Structurally identical to bits.Verdict — declared here so this file stays
 *  pure data with zero React-file imports. */
export type PickVerdict = 'correct' | 'accepted' | 'wrong';

export type ChallengeOption = {
  id: string;
  label: string;
  verdict: PickVerdict;
  /** Full feedback. Wrong picks: what was selected, why it fails, the
   *  category mismatch, and the correct choice — record-derived. */
  explain: string;
  /** Honest consequence class, rendered as its own line on wrong picks. */
  consequence?: ConsequenceClass;
};

export type ConnectionPick = {
  id: string;
  from: string;
  to: string;
  q1Label: string;
  q1: ChallengeOption[];
  q2Label: string;
  q2: ChallengeOption[];
};

export type OrderItem = {
  id: string;
  label: string;
  /** 1 = source/processor group, 2 = amplification group. Order is judged by
   *  the safety rule (all of group 1 before any of group 2) — the order inside
   *  a group is genuinely flexible, so the check does not pretend otherwise. */
  phase: 1 | 2;
};

export type PatchRow =
  | { id: string; label: string; fault: false; okExplain: string }
  | { id: string; label: string; fault: true; faultName: string; why: ChallengeOption[] };

export type PickStage = { kind: 'picks'; title: string; intro: string; picks: ConnectionPick[] };
export type OrderStage = {
  kind: 'order';
  title: string;
  intro: string;
  items: OrderItem[];
  solveExplain: string;
  wrongExplain: string;
};
export type FaultStage = { kind: 'faults'; title: string; intro: string; rows: PatchRow[] };
export type ChallengeStage = PickStage | OrderStage | FaultStage;

export type ChallengeDef = {
  id: 'A' | 'B';
  tabLabel: string;
  title: string;
  scene: string;
  /** Completion unit for af_cables (cableTypes CHALLENGE_*_UNIT). */
  unit: string;
  stages: ChallengeStage[];
  doneText: string;
};

// ─────────────────────────────────────────────────────────────────────────────
// Option helpers (labels for carried categories come from lesson01 so the two
// lessons can never drift apart)

function travels(
  id: CarriedType,
  verdict: PickVerdict,
  explain: string,
  consequence?: ConsequenceClass,
): ChallengeOption {
  return { id, label: carriedLabel(id), verdict, explain, consequence };
}

function cable(
  id: string,
  label: string,
  verdict: PickVerdict,
  explain: string,
  consequence?: ConsequenceClass,
): ChallengeOption {
  return { id, label, verdict, explain, consequence };
}

const Q1 = 'WHAT TRAVELS HERE?';
const Q2 = 'WHICH CABLE CARRIES IT?';

// ─────────────────────────────────────────────────────────────────────────────
// CHALLENGE A — small live show
// ─────────────────────────────────────────────────────────────────────────────

const A_PICKS: ConnectionPick[] = [
  {
    id: 'a_mic1',
    from: 'Vocal microphone 1',
    to: 'Stage box CH 1',
    q1Label: Q1,
    q1: [
      travels(
        'mic_level',
        'correct',
        'A microphone puts out mic-level analog audio — thousandths of a volt, the most fragile signal in the room. The stage box has a preamp that raises it to working level.',
      ),
      travels(
        'line_level',
        'wrong',
        'You picked LINE-LEVEL AUDIO. A microphone does not produce line level — its output is thousandths of a volt, far below the line level that professional gear uses. Treated as line level, it arrives faint and needs extra gain. What must travel here is MIC-LEVEL AUDIO.',
        'noise',
      ),
      travels(
        'speaker_level',
        'wrong',
        'You picked LOUDSPEAKER-LEVEL AUDIO — a power amplifier’s output, whole volts with real current behind it. Nothing on this line has been amplified; a microphone produces thousandths of a volt. What must travel here is MIC-LEVEL AUDIO.',
        'no_signal',
      ),
      travels(
        'digital_audio',
        'wrong',
        'You picked DIGITAL AUDIO. This microphone’s output is analog — a continuously varying mic-level voltage, not data. An XLR shell CAN carry AES3 digital, so identify what travels before you trust the plug. What must travel here is MIC-LEVEL AUDIO.',
        'no_signal',
      ),
    ],
    q2Label: Q2,
    q2: [
      cable(
        'xlr',
        '3-pin XLR microphone cable',
        'correct',
        'A balanced XLR microphone cable — shielded twisted pair in a latching shell, the standard professional choice for microphone connections. A balanced cable rejects interference, which matters on a long run.',
      ),
      cable(
        'ts_inst',
        '1/4-inch TS instrument cable',
        'wrong',
        'You picked a 1/4-inch TS instrument cable. It is unbalanced — one conductor plus shield — so it gives up the interference rejection a long mic run depends on, and its friction plug has no latch. The correct choice is a balanced XLR microphone cable.',
        'noise',
      ),
      cable(
        'spk_lead',
        'speakON-style loudspeaker cable',
        'wrong',
        'You picked a speakON-style loudspeaker cable. That family carries power-amplifier output only, and its shell does not even mate with microphone or line connectors. It is made that way so a loudspeaker line can never be plugged into a mic or line input. The correct choice is a balanced XLR microphone cable.',
        'no_signal',
      ),
    ],
  },
  {
    id: 'a_gtr_di',
    from: 'Electric guitar',
    to: 'DI box',
    q1Label: Q1,
    q1: [
      travels(
        'instrument_level',
        'correct',
        'A passive pickup produces instrument-level audio that needs a high-impedance input, which is what the DI box provides before converting the signal for the mic line.',
      ),
      travels(
        'mic_level',
        'wrong',
        'You picked MIC-LEVEL AUDIO. A pickup’s output is usually stronger than mic level and expects a high-impedance instrument input, not a mic preamp. Through the wrong input stage, the guitar sounds weak and dull. What must travel here is INSTRUMENT-LEVEL AUDIO.',
        'noise',
      ),
      travels(
        'line_level',
        'wrong',
        'You picked LINE-LEVEL AUDIO. A passive pickup is weaker than line level and needs a high-impedance input. Through the wrong input stage, the guitar sounds weak and dull. What must travel here is INSTRUMENT-LEVEL AUDIO.',
        'noise',
      ),
      travels(
        'speaker_level',
        'wrong',
        'You picked LOUDSPEAKER-LEVEL AUDIO. Nothing here is amplified — that category belongs to a power amplifier’s output terminals, not an instrument’s pickup. What must travel here is INSTRUMENT-LEVEL AUDIO.',
        'no_signal',
      ),
    ],
    q2Label: Q2,
    q2: [
      cable(
        'ts_inst',
        '1/4-inch TS instrument cable',
        'correct',
        'A 1/4-inch TS instrument cable — a single shielded small-gauge conductor built to carry a tiny high-impedance signal without picking up much noise.',
      ),
      cable(
        'ts_spk',
        'Speaker cable with 1/4-inch TS plugs',
        'wrong',
        'You picked a loudspeaker cable with 1/4-inch TS plugs. The plugs are identical, but the cable is two heavier unshielded conductors built for amplifier current — with no shield, an instrument-level signal riding it collects hum and buzz. The correct choice is a shielded TS instrument cable.',
        'noise',
      ),
      cable(
        'xlr',
        '3-pin XLR microphone cable',
        'wrong',
        'You picked an XLR microphone cable. A passive guitar’s output is an unbalanced 1/4-inch TS jack expecting a high-impedance instrument input — an XLR mic line is the wrong connector on one end and the wrong input stage on the other. The correct choice is a TS instrument cable into the DI.',
        'no_signal',
      ),
    ],
  },
  {
    id: 'a_di_box',
    from: 'DI box output',
    to: 'Stage box CH 3',
    q1Label: Q1,
    q1: [
      travels(
        'mic_level',
        'correct',
        'The DI converts the instrument signal for the mic line — what leaves its XLR output travels at mic level toward a preamp, like any microphone source.',
      ),
      travels(
        'instrument_level',
        'wrong',
        'You picked INSTRUMENT-LEVEL AUDIO — but that is what ENTERED the DI. The DI’s whole job is conversion: its XLR output feeds a mic line at mic level. What must travel here is MIC-LEVEL AUDIO.',
        'noise',
      ),
      travels(
        'line_level',
        'wrong',
        'You picked LINE-LEVEL AUDIO. The DI’s output is not at line level, the working level that professional gear uses. It feeds the stage box’s mic channel, which expects a mic-level signal for its preamp. What must travel here is MIC-LEVEL AUDIO.',
        'noise',
      ),
      travels(
        'digital_audio',
        'wrong',
        'You picked DIGITAL AUDIO. Nothing on this line is data — the DI passes an analog signal, converted for the mic line. What must travel here is MIC-LEVEL AUDIO.',
        'no_signal',
      ),
    ],
    q2Label: Q2,
    q2: [
      cable(
        'xlr',
        '3-pin XLR microphone cable',
        'correct',
        'A DI box usually has an XLR output. That is a balanced, latching mic-line connection, exactly what the stage box channel expects.',
      ),
      cable(
        'ts_inst',
        '1/4-inch TS instrument cable',
        'wrong',
        'You picked a TS instrument cable. Its plug fits neither the DI’s XLR output nor the stage box’s XLR input. It is unbalanced and has no latch. The run from the DI to the stage box needs a balanced, latching XLR mic line. The correct choice is a balanced XLR cable.',
        'no_signal',
      ),
      cable(
        'rca',
        'RCA (phono) cable',
        'wrong',
        'You picked an RCA cable — an unbalanced consumer connector held in only by friction. The stage box channel is an XLR mic input; an RCA plug does not mate with it. The correct choice is a balanced XLR cable.',
        'no_signal',
      ),
    ],
  },
  {
    id: 'a_sbox_net',
    from: 'Stage box',
    to: 'Network switch',
    q1Label: Q1,
    q1: [
      travels(
        'network_audio',
        'correct',
        'The digital stage box moves many channels as networked audio — audio riding an ordinary computer network. Both devices must be on the same network AND use the same protocol. The ports will not tell you, because they look like any network jack.',
      ),
      travels(
        'digital_audio',
        'wrong',
        'You picked DIGITAL AUDIO — the point-to-point formats like AES3 or S/PDIF. This stage box trunk carries MANY channels as NETWORKED AUDIO: audio on a computer network, where the protocol, not the connector, decides compatibility.',
        'no_signal',
      ),
      travels(
        'mic_level',
        'wrong',
        'You picked MIC-LEVEL AUDIO. Dozens of analog mic lines would need a multicore snake — this single network line carries them all as data after the stage box converts them. What travels here is NETWORKED AUDIO.',
        'no_signal',
      ),
      travels(
        'clock_sync',
        'wrong',
        'You picked CLOCK / SYNC — the timing reference that keeps digital devices sampling in step. The network does carry its own timing messages, but its main load is the audio itself — NETWORKED AUDIO.',
        'no_signal',
      ),
    ],
    q2Label: Q2,
    q2: [
      cable(
        'ethercon',
        'etherCON-style locking network trunk',
        'correct',
        'An etherCON-style locking network trunk — electrically it is standard Ethernet, in a tough locking shell made for the stage. Push in until the shell latch clicks, then pull back gently to confirm.',
      ),
      cable(
        'enet',
        'Ethernet patch cable (8P8C)',
        'accepted',
        'An ordinary Ethernet patch cable makes the same electrical connection. What it gives up is the lock and the tough shell, so it can vibrate or pull loose during a show. The difference is in reliability, not in the signal.',
      ),
      cable(
        'xlr',
        '3-pin XLR cable',
        'wrong',
        'You picked an XLR cable. An analog XLR line carries ONE balanced channel; this trunk is a computer-network connection carrying many channels as data, on 8P8C network connectors an XLR cannot mate with. The correct choice is a locking network trunk.',
        'no_signal',
      ),
    ],
  },
  {
    id: 'a_net_mixer',
    from: 'Network switch',
    to: 'Digital mixer (front of house)',
    q1Label: Q1,
    q1: [
      travels(
        'network_audio',
        'correct',
        'Networked audio — the show’s channels riding the computer network into the mixer’s network port. Matching ports do not prove compatible equipment; the protocol decides.',
      ),
      travels(
        'control_data',
        'accepted',
        'Mixer control and remote-control data travel on the same network line. The connection carries networked audio AND control — one more reason the protocol, not the plug, defines a network connection.',
      ),
      travels(
        'line_level',
        'wrong',
        'You picked LINE-LEVEL AUDIO. A network port is not an analog input — nothing analog crosses this link, and an analog line cable cannot mate with it. What travels here is NETWORKED AUDIO.',
        'no_signal',
      ),
      travels(
        'digital_audio',
        'wrong',
        'You picked DIGITAL AUDIO — the point-to-point formats like AES3 or S/PDIF. This link is a network connection: many channels as network traffic, where the protocol decides compatibility. What travels here is NETWORKED AUDIO.',
        'no_signal',
      ),
    ],
    q2Label: Q2,
    q2: [
      cable(
        'enet',
        'Ethernet patch cable (8P8C)',
        'correct',
        'A standard Ethernet patch cable with a high enough category rating. Its latch tab clicks into place, and at front of house the cable is away from people walking on stage.',
      ),
      cable(
        'ethercon',
        'etherCON-style locking network trunk',
        'accepted',
        'Equally valid: the locking shell adds protection and a secure latch, and changes nothing electrical. Choose by how exposed the cable run is and which connectors the equipment has.',
      ),
      cable(
        'phone_cord',
        'Telephone-style modular cord (6-position)',
        'wrong',
        'You picked a telephone-style modular cord. The narrower plug physically enters an 8P8C network jack but makes no working connection — and it can bend the jack’s outer contacts, leaving intermittent faults for the next proper cable. The correct choice is an Ethernet patch cable.',
        'equipment_risk',
      ),
      cable(
        'usb',
        'USB cable',
        'wrong',
        'You picked a USB cable. USB is a host-to-peripheral connection with its own connector family — it does not mate with an 8P8C network port on either end. The correct choice is an Ethernet patch cable.',
        'no_signal',
      ),
    ],
  },
  {
    id: 'a_mix_mains',
    from: 'Digital mixer main outputs',
    to: 'Powered main loudspeakers',
    q1Label: Q1,
    q1: [
      travels(
        'line_level',
        'correct',
        'A powered loudspeaker amplifies INSIDE the cabinet, so the mixer sends it line-level audio. Its power arrives separately, on a power cable — two connections, two different things traveling.',
      ),
      travels(
        'speaker_level',
        'wrong',
        'You picked LOUDSPEAKER-LEVEL AUDIO. There is no external power amplifier on this line — the powered cabinet amplifies internally and expects line level at its input. Speaker-level voltage into a line input can overdrive and damage the input circuitry. What travels here is LINE-LEVEL AUDIO.',
        'equipment_risk',
      ),
      travels(
        'ac_mains',
        'wrong',
        'You picked AC POWER. The cabinet’s power arrives on its own power cordset into its power inlet — never through the signal connector. Keeping power and signal on separate connections is the point of this design. What travels here is LINE-LEVEL AUDIO.',
        'danger',
      ),
      travels(
        'network_audio',
        'wrong',
        'You picked NETWORKED AUDIO. This feed is the analog line connection the cabinet’s input expects. The network ends at the mixer. What travels here is LINE-LEVEL AUDIO.',
        'no_signal',
      ),
    ],
    q2Label: Q2,
    q2: [
      cable(
        'xlr',
        'Balanced XLR line cables',
        'correct',
        'Balanced XLR line cables. Powered loudspeakers usually have XLR inputs, and these cables are balanced and latch in place for the long run to the mains.',
      ),
      cable(
        'spk_lead',
        'speakON-style loudspeaker cable',
        'wrong',
        'You picked a speakON-style loudspeaker cable. That carries power-amplifier output to PASSIVE cabinets — it is not how a line-level feed reaches a powered loudspeaker, and it does not mate with an XLR line input. The correct choice is a balanced XLR line cable.',
        'no_signal',
      ),
      cable(
        'ts_inst',
        '1/4-inch TS instrument cables',
        'wrong',
        'You picked TS instrument cables. They are unbalanced and have no latch. On a long main feed they give up interference rejection, and the friction plugs pull out under foot traffic. The correct choice is balanced, latching XLR line cables.',
        'unreliable',
      ),
    ],
  },
  {
    id: 'a_ac_main',
    from: 'Wall receptacle',
    to: 'Powered main loudspeaker',
    q1Label: Q1,
    q1: [
      travels(
        'ac_mains',
        'correct',
        'This is AC power from the wall. It runs the cabinet’s internal amplifier. It is dangerous to handle carelessly, and it never shares a connector with signal.',
      ),
      travels(
        'speaker_level',
        'wrong',
        'You picked LOUDSPEAKER-LEVEL AUDIO. A powered cabinet contains its own amplifier — no speaker-level line ever reaches it, and loudspeaker and AC power connections are never interchangeable in either direction. What travels here is AC POWER.',
        'danger',
      ),
      travels(
        'line_level',
        'wrong',
        'You picked LINE-LEVEL AUDIO — but that is the SIGNAL connection, arriving separately on XLR. What comes out of a wall receptacle is AC voltage, even when people call it “line”; treat every wall line as power. What travels here is AC POWER.',
        'danger',
      ),
      travels(
        'dc_power',
        'wrong',
        'You picked LOW-VOLTAGE DC POWER. Wall receptacles supply AC power — low-voltage DC exists only after a power adapter built for a specific device. Never treat an AC power line as harmless low voltage. What travels here is AC POWER.',
        'danger',
      ),
    ],
    q2Label: Q2,
    q2: [
      cable(
        'iec',
        'IEC C13/C14 detachable power cordset',
        'correct',
        'A detachable IEC C13/C14 cordset into the cabinet’s power inlet — three conductors: line, neutral and safety ground. Never go over the rating printed on the cord jacket, and take a damaged power cord out of service immediately.',
      ),
      cable(
        'pcon',
        'powerCON-type locking power cordset',
        'accepted',
        'Many stage cabinets have a locking powerCON-type inlet instead — the inlet on the equipment decides which cordset is right. Treat it just as seriously: it is an AC power connection, so the power must be off before you connect or disconnect it.',
      ),
      cable(
        'spk_lead',
        'speakON-style loudspeaker cable',
        'wrong',
        'You picked a speakON-style loudspeaker cable. It is NEVER an AC power connector — its twist lock looks like the one on some power connectors, but the two connectors are never interchangeable, and no adapter between loudspeaker and AC power connections is ever acceptable. The correct choice is the power cordset made for the cabinet’s power inlet.',
        'danger',
      ),
      cable(
        'ts_inst',
        '1/4-inch TS instrument cable',
        'wrong',
        'You picked an instrument cable. Signal connectors never carry AC power — an instrument cable is neither built nor insulated for wall voltage, and using signal connectors for AC power is never acceptable. The correct choice is a proper power cordset.',
        'danger',
      ),
    ],
  },
  {
    id: 'a_mix_amp',
    from: 'Digital mixer monitor send',
    to: 'Power amplifier input',
    q1Label: Q1,
    q1: [
      travels(
        'line_level',
        'correct',
        'The mixer’s monitor send is a line-level output feeding the amplifier’s input. Line level is the working level that professional gear uses.',
      ),
      travels(
        'speaker_level',
        'wrong',
        'You picked LOUDSPEAKER-LEVEL AUDIO — but that is what leaves the amplifier’s OUTPUT terminals. Speaker level never feeds a mic or line input: speaker-level voltage there can overdrive and damage the circuitry. What travels here is LINE-LEVEL AUDIO.',
        'equipment_risk',
      ),
      travels(
        'mic_level',
        'wrong',
        'You picked MIC-LEVEL AUDIO. A mixer output is far above mic level — and the amplifier’s input expects a line-level source, not a fragile mic signal needing a preamp. What travels here is LINE-LEVEL AUDIO.',
        'noise',
      ),
      travels(
        'network_audio',
        'wrong',
        'You picked NETWORKED AUDIO. The network ends at the mixer — this send is an analog line-level connection into the amplifier. What travels here is LINE-LEVEL AUDIO.',
        'no_signal',
      ),
    ],
    q2Label: Q2,
    q2: [
      cable(
        'xlr',
        'Balanced XLR line cable',
        'correct',
        'A balanced XLR line cable. Amplifiers and processors usually have XLR inputs, and this cable latches and rejects interference on the run to the amp rack.',
      ),
      cable(
        'rca',
        'RCA (phono) cable',
        'wrong',
        'You picked an RCA cable. It is unbalanced, it is held in only by friction, and it suits short runs only. For a monitor feed crossing a stage, the balanced, latching XLR line is the correct choice.',
        'noise',
      ),
      cable(
        'spk_lead',
        'speakON-style loudspeaker cable',
        'wrong',
        'You picked a speakON-style loudspeaker cable — but that family carries the amplifier’s OUTPUT. The amplifier’s input side is a line-level connection on XLR. Using a different connector family on each side keeps the two levels from ever meeting. The correct choice is a balanced XLR line cable.',
        'no_signal',
      ),
    ],
  },
  {
    id: 'a_amp_mon',
    from: 'Power amplifier output',
    to: 'Passive stage monitor',
    q1Label: Q1,
    q1: [
      travels(
        'speaker_level',
        'correct',
        'An amplifier’s output is loudspeaker-level audio, with enough voltage and current to drive a loudspeaker. It goes to loudspeaker terminals, over speaker cable sized for the job — never into a mic or line input.',
      ),
      travels(
        'line_level',
        'wrong',
        'You picked LINE-LEVEL AUDIO — but that is what FED the amplifier. What leaves it is loudspeaker-level drive; treating this line as line level invites patching it into an input, and speaker-level voltage into an input can damage it. What travels here is LOUDSPEAKER-LEVEL AUDIO.',
        'equipment_risk',
      ),
      travels(
        'mic_level',
        'wrong',
        'You picked MIC-LEVEL AUDIO. A passive monitor needs an amplifier’s drive — mic level is thousandths of a volt, and almost nothing audible would result. What travels here is LOUDSPEAKER-LEVEL AUDIO.',
        'no_signal',
      ),
      travels(
        'ac_mains',
        'wrong',
        'You picked AC POWER. The amplifier’s output is audio drive, not AC power — and loudspeaker and AC power connections are never interchangeable, in either direction. What travels here is LOUDSPEAKER-LEVEL AUDIO.',
        'danger',
      ),
    ],
    q2Label: Q2,
    q2: [
      cable(
        'spk_lead',
        'speakON-style loudspeaker cable',
        'correct',
        'A speakON-style loudspeaker cable — two heavier unshielded conductors sized for the current, in a twist-locking, touch-protected shell. First mute the line or power it down. Then insert the plug, twist until it clicks, and confirm the lock with a firm tug. Many amps have combo outputs that take speakON or 1/4-inch plugs, and older ones have a plain 1/4-inch TS jack. Whichever jack it is, the cable must be loudspeaker cable.',
      ),
      cable(
        'ts_inst',
        '1/4-inch TS instrument cable',
        'wrong',
        'You picked a 1/4-inch TS instrument cable. Its single shielded small-gauge conductor is built for tiny signals, not amplifier current: on a loudspeaker run it loses power in the small conductor, can heat up at higher power, and can fail — putting the amplifier at risk. The correct choice is a loudspeaker cable.',
        'equipment_risk',
      ),
      cable(
        'iec',
        'IEC power cordset',
        'wrong',
        'You picked a power cordset. Power cordsets carry wall power. Never connect an AC power connector to loudspeaker wiring: no adapter between loudspeaker and AC power connections is ever acceptable. The correct choice is a loudspeaker cable.',
        'danger',
      ),
      cable(
        'xlr',
        '3-pin XLR microphone cable',
        'wrong',
        'You picked an XLR microphone cable — a shielded twisted pair for mic-level signals. It does not mate with the amplifier’s speaker output, and its small shielded conductors are not loudspeaker cable in any case. The correct choice is a loudspeaker cable.',
        'no_signal',
      ),
    ],
  },
];

const A_ORDER: OrderStage = {
  kind: 'order',
  title: 'POWER-UP SEQUENCE',
  intro:
    'Everything is cabled. Tap the equipment in the order it should power up — numbered badges show your sequence, and tapping an item again removes it. When all five are ordered, confirm.',
  items: [
    { id: 'net', label: 'Network switch & stage box', phase: 1 },
    { id: 'computer', label: 'Computer (playback & control)', phase: 1 },
    { id: 'mixer', label: 'Digital mixer', phase: 1 },
    { id: 'amp', label: 'Power amplifier (stage monitor)', phase: 2 },
    { id: 'mains', label: 'Powered main loudspeakers', phase: 2 },
  ],
  solveExplain:
    'Sources and processors first, amplification LAST. That way, any noise the upstream equipment makes as it starts up is not amplified into the room. Within the source group the exact order is flexible; the amplification rule is not. Power-down runs in REVERSE: amplifiers and powered loudspeakers off FIRST, sources last.',
  wrongExplain:
    'Not yet. The rule: every source and processor powers up BEFORE anything that amplifies — the power amplifier and the powered mains come up last, so no startup noise from the upstream equipment is amplified into the room. Within the source group the exact order is flexible. The sequence has been cleared — order it again.',
};

const A_FAULTS: FaultStage = {
  kind: 'faults',
  title: 'FAULT HUNT',
  intro:
    'The show is patched — but ONE connection in this list is wrong. Read it line by line, tap the faulty connection, then name exactly why it fails.',
  rows: [
    {
      id: 'af_mic1',
      label: 'Vocal mic 1 → Stage box CH 1 — balanced XLR microphone cable',
      fault: false,
      okExplain:
        'That line is correct: a mic-level source on a balanced, latching XLR microphone cable — the standard mic connection.',
    },
    {
      id: 'af_mic2',
      label: 'Vocal mic 2 → Stage box CH 2 — balanced XLR microphone cable',
      fault: false,
      okExplain:
        'That line is correct: same as channel 1 — mic level on a balanced XLR mic cable into the stage box.',
    },
    {
      id: 'af_gtr',
      label: 'Electric guitar → DI box → Stage box CH 3 — TS instrument cable into the DI, XLR out',
      fault: false,
      okExplain:
        'That line is correct: instrument level travels on a shielded instrument cable into the DI, which converts it for the mic line on a balanced XLR.',
    },
    {
      id: 'af_net',
      label: 'Stage box → Network switch → Digital mixer — locking network trunk lines',
      fault: false,
      okExplain:
        'That line is correct: networked audio on locked etherCON-style trunk connections — electrically standard Ethernet, with a lock that suits stage use.',
    },
    {
      id: 'af_comp',
      label: 'Computer (playback) → Network switch — Ethernet patch cable',
      fault: false,
      okExplain:
        'That line is correct: the computer joins the audio network on a standard Ethernet patch cable — the protocol, not the plug, is what lets it carry audio.',
    },
    {
      id: 'af_mains',
      label: 'Mixer main outputs → Powered mains — balanced XLR line cables; power from the wall on IEC cordsets',
      fault: false,
      okExplain:
        'That line is correct: line level to the powered cabinets on XLR, power arriving separately from the wall — signal and power on separate connections, as they must be.',
    },
    {
      id: 'af_amp_mon',
      label: 'Power amplifier output → Passive stage monitor — 1/4-inch instrument cable',
      fault: true,
      faultName: 'Instrument cable on a loudspeaker run',
      why: [
        {
          id: 'why_current',
          label: 'Wrong cable construction: an instrument cable cannot carry amplifier current',
          verdict: 'correct',
          explain:
            'Exactly. An instrument cable is a single shielded small-gauge conductor built for tiny signals. Under amplifier current it loses power in the small conductor, can heat up at higher power, and can fail — a reliability problem that puts the amplifier at risk. This run needs loudspeaker cable: two heavier unshielded conductors sized for the job.',
          consequence: 'equipment_risk',
        },
        {
          id: 'why_fit',
          label: 'The plugs will not fit the amplifier or the monitor',
          verdict: 'wrong',
          explain:
            'They fit — many amps have combo outputs that take speakON or 1/4-inch plugs, and older amps and cabinets have a plain 1/4-inch TS jack, so an instrument cable plugs right in. That is what makes this the classic wrong-cable trap. Fitting is never proof of correctness; the cable construction is the problem here.',
        },
        {
          id: 'why_hum',
          label: 'The cable is unbalanced, so the monitor will hum',
          verdict: 'wrong',
          explain:
            'Noise is not the issue at loudspeaker level — the signal is far stronger than any hum the cable picks up. The issue is CURRENT: the small shielded conductor is not built to carry amplifier output. That is a heat-and-failure problem, not a hum problem.',
        },
      ],
    },
  ],
};

// ─────────────────────────────────────────────────────────────────────────────
// CHALLENGE B — small recording studio
// ─────────────────────────────────────────────────────────────────────────────

const B_PICKS: ConnectionPick[] = [
  {
    id: 'b_mic',
    from: 'Vocal microphone',
    to: 'Interface input 1 (combo)',
    q1Label: Q1,
    q1: [
      travels(
        'mic_level',
        'correct',
        'Mic-level analog audio — thousandths of a volt into the combo input’s mic-gain path, where the interface’s preamp raises it to working level.',
      ),
      travels(
        'instrument_level',
        'wrong',
        'You picked INSTRUMENT-LEVEL AUDIO — a pickup’s output, which needs a high-impedance instrument input. A microphone’s output is weaker still. It is mic level, and it goes into the mic-gain path. What must travel here is MIC-LEVEL AUDIO.',
        'noise',
      ),
      travels(
        'line_level',
        'wrong',
        'You picked LINE-LEVEL AUDIO. A microphone produces thousandths of a volt — far below line level; sending it into a line path leaves it faint, so it needs extra gain. What must travel here is MIC-LEVEL AUDIO.',
        'noise',
      ),
      travels(
        'digital_audio',
        'wrong',
        'You picked DIGITAL AUDIO. The microphone’s output is analog — the conversion to data happens later, inside the interface. What must travel here is MIC-LEVEL AUDIO.',
        'no_signal',
      ),
    ],
    q2Label: Q2,
    q2: [
      cable(
        'xlr',
        '3-pin XLR microphone cable',
        'correct',
        'A balanced XLR microphone cable into the combo receptacle’s XLR path — the mic-gain path. The interface’s manual explains how it supplies phantom power.',
      ),
      cable(
        'ts_inst',
        '1/4-inch TS instrument cable',
        'wrong',
        'You picked a TS instrument cable. A 1/4-inch plug uses the combo’s OTHER electrical path, typically for line or instrument signals. Phantom power is normally on the XLR pins only. The mic belongs on the XLR path, on a balanced microphone cable.',
        'noise',
      ),
      cable(
        'rca',
        'RCA (phono) cable',
        'wrong',
        'You picked an RCA cable — an unbalanced consumer connector. A combo receptacle takes a 1/4-inch plug in the center and an XLR on the contacts around it; an RCA plug mates with neither path. The correct choice is a balanced XLR microphone cable.',
        'no_signal',
      ),
    ],
  },
  {
    id: 'b_gtr_di',
    from: 'Electric guitar',
    to: 'DI box',
    q1Label: Q1,
    q1: [
      travels(
        'instrument_level',
        'correct',
        'A passive pickup produces instrument-level audio that needs a high-impedance input, which is what the DI box provides before converting the signal for the mic line.',
      ),
      travels(
        'mic_level',
        'wrong',
        'You picked MIC-LEVEL AUDIO. A pickup’s output is usually stronger than mic level and expects a high-impedance instrument input. Through the wrong input stage, the guitar sounds weak and dull. What must travel here is INSTRUMENT-LEVEL AUDIO.',
        'noise',
      ),
      travels(
        'line_level',
        'wrong',
        'You picked LINE-LEVEL AUDIO. A passive pickup is weaker than line level and needs a high-impedance instrument input. What must travel here is INSTRUMENT-LEVEL AUDIO.',
        'noise',
      ),
      travels(
        'headphone_level',
        'wrong',
        'You picked HEADPHONE AUDIO — a small amplifier’s output for driving headphones. A pickup is not an amplifier output of any kind. What must travel here is INSTRUMENT-LEVEL AUDIO.',
        'no_signal',
      ),
    ],
    q2Label: Q2,
    q2: [
      cable(
        'ts_inst',
        '1/4-inch TS instrument cable',
        'correct',
        'A 1/4-inch TS instrument cable — a single shielded small-gauge conductor built to carry a tiny high-impedance signal without picking up much noise.',
      ),
      cable(
        'ts_spk',
        'Speaker cable with 1/4-inch TS plugs',
        'wrong',
        'You picked a loudspeaker cable with identical TS plugs. It has no shield, just two heavier conductors built for amplifier current, so the instrument signal riding it collects hum and buzz. The correct choice is a shielded TS instrument cable.',
        'noise',
      ),
      cable(
        'rca',
        'RCA (phono) cable',
        'wrong',
        'You picked an RCA cable — an unbalanced consumer connector. The guitar’s output and the DI’s input are 1/4-inch jacks; an RCA plug mates with neither end. The correct choice is a TS instrument cable.',
        'no_signal',
      ),
    ],
  },
  {
    id: 'b_di_iface',
    from: 'DI box output',
    to: 'Interface input 2 (combo, XLR path)',
    q1Label: Q1,
    q1: [
      travels(
        'mic_level',
        'correct',
        'The DI converts the instrument signal for the mic line — its XLR output feeds the interface’s mic-gain path at mic level, like any microphone source.',
      ),
      travels(
        'instrument_level',
        'wrong',
        'You picked INSTRUMENT-LEVEL AUDIO — that is what ENTERED the DI. What leaves its XLR output has been converted for the mic line. What must travel here is MIC-LEVEL AUDIO.',
        'noise',
      ),
      travels(
        'line_level',
        'wrong',
        'You picked LINE-LEVEL AUDIO. The DI feeds the interface’s mic-gain path, not a line input — its output travels at mic level toward the preamp. What must travel here is MIC-LEVEL AUDIO.',
        'noise',
      ),
      travels(
        'digital_audio',
        'wrong',
        'You picked DIGITAL AUDIO. The DI passes an analog signal — data begins inside the interface, not here. What must travel here is MIC-LEVEL AUDIO.',
        'no_signal',
      ),
    ],
    q2Label: Q2,
    q2: [
      cable(
        'xlr',
        '3-pin XLR microphone cable',
        'correct',
        'A DI box usually has an XLR output. The cable is balanced, it latches, and it goes into the combo input’s XLR path.',
      ),
      cable(
        'ts_inst',
        '1/4-inch TS instrument cable',
        'wrong',
        'You picked a TS instrument cable. A TS plug does not fit the DI’s XLR output. At the interface it would go into the combo’s 1/4-inch path, not the mic-gain path the DI output is meant for, and it is unbalanced. The correct choice is a balanced XLR cable.',
        'no_signal',
      ),
      cable(
        'spk_lead',
        'speakON-style loudspeaker cable',
        'wrong',
        'You picked a speakON-style loudspeaker cable — the power-amplifier output family. It does not mate with any input on the interface. It is made that way so a loudspeaker line can never be plugged into a mic or line input. The correct choice is a balanced XLR cable.',
        'no_signal',
      ),
    ],
  },
  {
    id: 'b_iface_mon',
    from: 'Interface line outputs',
    to: 'Powered monitors',
    q1Label: Q1,
    q1: [
      travels(
        'line_level',
        'correct',
        'The interface’s line outputs feed the powered monitors at line level — each cabinet amplifies internally, and its power arrives separately from the wall.',
      ),
      travels(
        'headphone_level',
        'wrong',
        'You picked HEADPHONE AUDIO — a small amplifier’s output, from the headphone jack. The line outputs are a different connection at line level; mixing the two up is a common studio wiring mistake. What travels here is LINE-LEVEL AUDIO.',
        'noise',
      ),
      travels(
        'speaker_level',
        'wrong',
        'You picked LOUDSPEAKER-LEVEL AUDIO. Powered monitors amplify inside the cabinet — no speaker-level line ever reaches them, and speaker-level voltage into a line input can overdrive and damage it. What travels here is LINE-LEVEL AUDIO.',
        'equipment_risk',
      ),
      travels(
        'digital_audio',
        'wrong',
        'You picked DIGITAL AUDIO. The interface has already converted the data. What leaves its line outputs is analog line level, which is what the monitors’ inputs expect. What travels here is LINE-LEVEL AUDIO.',
        'no_signal',
      ),
    ],
    q2Label: 'BALANCED OR UNBALANCED?',
    q2: [
      cable(
        'trs_bal',
        'Balanced TRS line cables',
        'correct',
        'Balanced TRS line cables — tip +, ring −, sleeve shield. The balanced connection rejects interference, which is why it is the default choice wherever the monitors provide balanced inputs.',
      ),
      cable(
        'xlr_bal',
        'Balanced TRS-to-XLR line cables',
        'accepted',
        'Equally correct where the monitors carry XLR inputs — a TRS plug at the interface’s line output, an XLR plug at the monitor: the same balanced connection. Pick by the jacks on the equipment.',
      ),
      cable(
        'rca_unbal',
        'Unbalanced TS-to-RCA cables',
        'accepted',
        'This works where the monitors provide RCA inputs: a TS plug at the interface’s line output (most interface outputs accept one — check the manual), an RCA plug at the monitor. It is unbalanced, though, so keep the runs short and expect less interference rejection than the balanced choice gives you.',
      ),
      cable(
        'spk_lead',
        'speakON-style loudspeaker cable',
        'wrong',
        'You picked a speakON-style loudspeaker cable. Powered monitors take a LINE-LEVEL feed — no loudspeaker-level line ever reaches them, and a speakON cable does not mate with a line input. The correct choice is a balanced TRS line cable (TRS-to-XLR where the monitor has XLR inputs), or TS-to-RCA where RCA is what the monitor offers.',
        'no_signal',
      ),
    ],
  },
  {
    id: 'b_hp',
    from: 'Interface headphone output',
    to: 'Headphones',
    q1Label: Q1,
    q1: [
      travels(
        'headphone_level',
        'correct',
        'Headphone audio — a small amplifier’s output, enough to drive headphones. Headphone outputs can reach levels harmful to hearing: set the volume low before putting headphones on, then raise it.',
      ),
      travels(
        'line_level',
        'wrong',
        'You picked LINE-LEVEL AUDIO. The headphone jack is driven by its own small amplifier — that is what makes it a headphone output; the line outputs are a separate connection. Treating one as the other is how monitors end up wired to the wrong jack. What travels here is HEADPHONE AUDIO.',
        'noise',
      ),
      travels(
        'speaker_level',
        'wrong',
        'You picked LOUDSPEAKER-LEVEL AUDIO. A headphone amplifier’s voltage is often near line level; the difference is the current it delivers into low-impedance headphones — still far less than a loudspeaker needs. What travels here is HEADPHONE AUDIO.',
        'no_signal',
      ),
      travels(
        'dc_power',
        'wrong',
        'You picked LOW-VOLTAGE DC POWER. This line is not a DC power feed. It carries audio from a small amplifier to the headphones. What travels here is HEADPHONE AUDIO.',
        'no_signal',
      ),
    ],
    q2Label: 'WHICH CONNECTION CARRIES IT?',
    q2: [
      cable(
        'trs_st',
        'The headphones’ TRS plug (stereo wiring: tip left, ring right, sleeve common)',
        'correct',
        'The headphones’ own TRS plug in stereo wiring — tip left, ring right, sleeve common return. Same plug family as a balanced cable, entirely different job: the equipment on each end decides which job a TRS connection does.',
      ),
      cable(
        'trrs',
        '3.5 mm TRRS headset plug (via adapter)',
        'wrong',
        'You picked a TRRS headset plug. Its fourth contact is a microphone path this stereo jack does not provide — playback may work, but the mic is unavailable, and with many combinations of plug and jack, the ground lands on the wrong contact: the sound turns thin, with the vocal and other center sounds nearly gone. The correct choice is the headphones’ own TRS stereo plug.',
        'unreliable',
      ),
      cable(
        'xlr',
        'XLR microphone cable',
        'wrong',
        'You picked an XLR microphone cable — a balanced mono mic-line connection. A headphone output is an unbalanced stereo jack; an XLR does not mate with it, and it carries one channel, not two. The correct choice is the headphones’ TRS stereo plug.',
        'no_signal',
      ),
    ],
  },
  {
    id: 'b_dc',
    from: 'DC power adapter',
    to: 'Interface DC inlet',
    q1Label: Q1,
    q1: [
      travels(
        'dc_power',
        'correct',
        'Low-voltage DC power from the adapter — voltage and polarity must match the device, and the current rating must be at or above what the device needs. Only the printed labels tell you these values: one on the supply, one beside the device jack.',
      ),
      travels(
        'ac_mains',
        'wrong',
        'You picked AC POWER. AC power is only on the wall side of the adapter. What travels from the adapter to the device is low-voltage DC. (Some adapters DO output AC through the same kind of barrel plug, so always go by the label, never the plug.)',
        'equipment_risk',
      ),
      travels(
        'hybrid_power_data',
        'wrong',
        'You picked POWER + DATA TOGETHER. A barrel connector carries power only — there is no data path in it. USB and PoE (Power over Ethernet) can carry power and data together. What travels here is LOW-VOLTAGE DC POWER.',
        'no_signal',
      ),
      travels(
        'line_level',
        'wrong',
        'You picked LINE-LEVEL AUDIO. Nothing on this line is audio — it is the device’s power feed, low-voltage DC from the adapter. What travels here is LOW-VOLTAGE DC POWER.',
        'no_signal',
      ),
    ],
    q2Label: 'WHICH SUPPLY PROVIDES IT?',
    q2: [
      cable(
        'dc_match',
        'The DC barrel supply whose label matches the device label',
        'correct',
        'The supply whose printed output matches the label beside the device jack — voltage, DC type, polarity symbol, and a current rating at or above the device’s requirement. Check every item, every time. A plug that fits proves none of it.',
      ),
      cable(
        'dc_fits',
        'Any barrel supply whose plug fits the jack',
        'wrong',
        'You picked “any barrel that fits.” Fit proves nothing: identical plugs ship on 5 V, 9 V, 12 V and higher supplies, in both polarities, and in AC-output versions. Wrong voltage, AC on a DC input, or reversed polarity can damage the device immediately. The correct choice is the supply whose label matches the device label — every item.',
        'equipment_risk',
      ),
      cable(
        'usbc_pd',
        'A USB-C Power Delivery source',
        'wrong',
        'You picked a USB-C PD source. Some interfaces do accept USB-C power, and the manual will say so. But this inlet is a barrel jack, and a USB-C plug does not mate with it. What a port can do depends on the equipment, not the plug shape. The correct choice is the barrel supply whose label matches the device label.',
        'no_signal',
      ),
    ],
  },
];

const B_DATA: PickStage = {
  kind: 'picks',
  title: 'DATA & CONTROL',
  intro: 'Data and control connections have a direction. For each one, pick what travels, then which way around it connects.',
  picks: [
    {
      id: 'b_usb',
      from: 'Audio interface',
      to: 'Computer',
      q1Label: Q1,
      q1: [
        travels(
          'digital_audio',
          'correct',
          'The audio crosses as computer data — digital audio over USB. The interface converts the audio, and the computer records the data.',
        ),
        travels(
          'hybrid_power_data',
          'accepted',
          'POWER + DATA TOGETHER is also a fair answer: many interfaces draw their power from the computer over the same cable that carries the data.',
        ),
        travels(
          'line_level',
          'wrong',
          'You picked LINE-LEVEL AUDIO. Nothing analog crosses this link — line level lives on the interface’s analog jacks; the computer receives data. What travels here is DIGITAL AUDIO.',
          'no_signal',
        ),
        travels(
          'network_audio',
          'wrong',
          'You picked NETWORKED AUDIO — audio riding a computer network on Ethernet-based systems. USB is a host-to-peripheral connection, not a network. What travels here is DIGITAL AUDIO over USB.',
          'no_signal',
        ),
      ],
      q2Label: 'WHICH WAY AROUND?',
      q2: [
        cable(
          'usb_ok',
          'Type-A/C end to the computer, Type-B end to the interface',
          'correct',
          'On this cable the B end sets the roles: the squarish Type-B socket lives on the peripheral, so the A (or C) end is the HOST end — the computer — and the two cannot be swapped. (On a USB-C to USB-C cable either end can be host; the devices negotiate the roles.)',
        ),
        cable(
          'usb_rev',
          'Type-B end to the computer, Type-A end to the interface',
          'wrong',
          'Backwards. Type-B is the PERIPHERAL end, and it goes into the socket on the interface. The other end of this cable (A, or C on a C-to-B cable) is the host end, facing the computer. The two plugs have different shapes on purpose, so the cable will not connect the wrong way around. The correct answer is A/C to the computer, B to the interface.',
          'no_signal',
        ),
        cable(
          'usb_any',
          'Either way — USB ends are interchangeable',
          'wrong',
          'Not on this cable: the A and B shapes are keyed to their roles so a host port is never plugged into another host port. A (or the C end of a C-to-B cable) faces the host; B marks the peripheral. Only on a USB-C to USB-C cable can either end be host — there the devices negotiate the roles.',
          'no_signal',
        ),
      ],
    },
    {
      id: 'b_midi',
      from: 'MIDI controller',
      to: 'Audio interface (5-pin DIN)',
      q1Label: Q1,
      q1: [
        travels(
          'control_data',
          'correct',
          'MIDI is control data — which note, how hard, which knob moved. No sound ever travels down a MIDI cable; the receiving equipment makes the sound when told to.',
        ),
        travels(
          'digital_audio',
          'wrong',
          'You picked DIGITAL AUDIO. A MIDI cable carries instructions, never audio — the sound comes from the instrument that receives those instructions, through its own audio outputs. What travels here is CONTROL DATA.',
          'no_signal',
        ),
        travels(
          'mic_level',
          'wrong',
          'You picked MIC-LEVEL AUDIO. A MIDI cable can share the shielded two-conductor construction of a mic cable, but the systems are unrelated — MIDI sends its instructions one way, as digital pulses of current. What travels here is CONTROL DATA.',
          'no_signal',
        ),
        travels(
          'clock_sync',
          'wrong',
          'You picked CLOCK / SYNC — the sample-timing reference between digital audio devices. That is a different system entirely; this DIN cable carries MIDI performance instructions. What travels here is CONTROL DATA.',
          'no_signal',
        ),
      ],
      q2Label: 'WHICH PORTS?',
      q2: [
        cable(
          'midi_ok',
          'Controller MIDI OUT → Interface MIDI IN',
          'correct',
          'Data flows one way: OUT of the sender and INTO the receiver. (A THRU jack passes on a copy of what reaches IN, so THRU to IN is right for a chain too.) The controller is the sender, so its OUT feeds the interface’s IN. Two-way communication would take a second cable.',
        ),
        cable(
          'midi_rev',
          'Controller MIDI IN → Interface MIDI OUT',
          'wrong',
          'That direction carries data INTO the controller — the interface would be the sender. The controller’s performance leaves through its OUT, into the interface’s IN. The correct hookup is the controller’s OUT to the interface’s IN.',
          'no_signal',
        ),
        cable(
          'midi_oo',
          'Controller MIDI OUT → Interface MIDI OUT',
          'wrong',
          'OUT to OUT does nothing, because both ends are senders. It does no harm either. Data flows from OUT to IN: the controller’s OUT into the interface’s IN.',
          'no_signal',
        ),
      ],
    },
  ],
};

const B_FAULTS: FaultStage = {
  kind: 'faults',
  title: 'FAULT HUNT',
  intro:
    'TWO connections in this patch list are wrong. Find both — tap a suspect line, then name exactly why it fails.',
  rows: [
    {
      id: 'bf_mic',
      label: 'Vocal mic → Interface input 1 — balanced XLR microphone cable into the combo’s XLR path',
      fault: false,
      okExplain:
        'That line is correct: mic level on a balanced XLR cable into the mic-gain path, with phantom power supplied as the interface manual describes.',
    },
    {
      id: 'bf_gtr',
      label: 'Electric guitar → DI box → Interface input 2 — TS instrument cable in, XLR out',
      fault: false,
      okExplain:
        'That line is correct: instrument level on shielded instrument cable into the DI, converted for the mic line on a balanced XLR.',
    },
    {
      id: 'bf_usb',
      label: 'Interface ↔ Computer — USB cable, Type-B end at the interface',
      fault: false,
      okExplain:
        'That line is correct: digital audio travels on it as data, with the Type-B peripheral end at the interface and the host end at the computer.',
    },
    {
      id: 'bf_monL',
      label: 'Powered monitor LEFT — fed from the interface’s headphone jack with a TRS cable',
      fault: true,
      faultName: 'Monitor fed from the headphone output',
      why: [
        {
          id: 'bwhy_lr',
          label: 'A stereo headphone feed into a balanced input cancels the center of the mix',
          verdict: 'correct',
          explain:
            'Exactly. A headphone jack is an unbalanced STEREO output on one TRS plug. Into the monitor’s balanced input, left lands on the + leg and right on the − leg — and a balanced input amplifies the difference between its legs, so center-panned content largely cancels: thin, hollow sound with the vocal and bass nearly missing. The connection is wrong, but it does no damage. Feed each monitor from a line output.',
          consequence: 'noise',
        },
        {
          id: 'bwhy_dmg',
          label: 'Headphone level will damage the monitor’s input',
          verdict: 'wrong',
          explain:
            'No — this is a wrong connection, not a damaging one. The problem is how it is wired: stereo on one plug goes into a balanced input, which amplifies the difference between its legs. Feed the monitor from a line output instead. Nothing needs repair.',
        },
        {
          id: 'bwhy_fit',
          label: 'A TRS plug cannot mate with the monitor’s input',
          verdict: 'wrong',
          explain:
            'It mates perfectly — which is exactly the trap. The same TRS plug serves balanced mono and unbalanced stereo, and nothing on the plug distinguishes them. Fitting proves nothing; what the jack at each end does is what matters.',
        },
      ],
    },
    {
      id: 'bf_monR',
      label: 'Powered monitor RIGHT — fed from interface line output 2 with a balanced TRS cable',
      fault: false,
      okExplain:
        'That line is correct: a line output into the powered monitor’s balanced input on a balanced TRS cable. (Its LEFT-side partner is worth a second look.)',
    },
    {
      id: 'bf_midi',
      label: 'MIDI controller MIDI OUT → Interface MIDI IN — 5-pin DIN cable',
      fault: false,
      okExplain: 'That line is correct: control data flowing from OUT to IN, the direction MIDI data moves (THRU only repeats what reaches IN).',
    },
    {
      id: 'bf_dc',
      label: 'Interface DC inlet (label: 9 V DC, center-negative) — powered from a 12 V center-positive adapter whose barrel fits',
      fault: true,
      faultName: 'Wrong DC supply on a barrel that fits',
      why: [
        {
          id: 'bwhy_label',
          label: 'The supply label does not match the device label — wrong voltage AND polarity',
          verdict: 'correct',
          explain:
            'Exactly. The supply must match the device on voltage, DC type and polarity symbol, and its current rating must be at or above what the device needs. This one is wrong on voltage AND polarity. A supply that fits but has the wrong voltage or polarity can damage the device immediately. A barrel that fits proves nothing.',
          consequence: 'equipment_risk',
        },
        {
          id: 'bwhy_size',
          label: 'The barrel is the wrong size for the jack',
          verdict: 'wrong',
          explain:
            'It does fit, and that is the problem. Barrel plugs carry no electrical information at all; identical plugs ship on 5 V, 9 V, 12 V and higher supplies, in both polarities. Go by the label, never by the fit.',
        },
        {
          id: 'bwhy_close',
          label: 'Only the voltage matters, and 12 V is close enough to 9 V',
          verdict: 'wrong',
          explain:
            'Voltage, polarity and DC-vs-AC type must ALL match, and the current rating must be at or above the device’s need — this supply is wrong on two of them. Too much voltage can damage equipment on its own, and so can reversed polarity.',
        },
      ],
    },
  ],
};

// ─────────────────────────────────────────────────────────────────────────────
// The two challenges

export const CHALLENGE_A: ChallengeDef = {
  id: 'A',
  tabLabel: 'SHOW A',
  title: 'SMALL LIVE SHOW',
  scene:
    'Two vocal microphones · electric guitar into a DI box · stage box on a network trunk · network switch · digital mixer · computer for playback and control · two powered main loudspeakers · power amplifier driving one passive stage monitor · wall power.',
  unit: CHALLENGE_A_UNIT,
  stages: [
    {
      kind: 'picks',
      title: 'SIGNAL PATH',
      intro:
        'Every connection below names its two ends. Pick what must travel between them, then the cable that makes the connection. If a pick is wrong, try again.',
      picks: A_PICKS,
    },
    A_ORDER,
    A_FAULTS,
  ],
  doneText: 'SHOW A cabled, powered in order, and the planted fault caught — challenge complete.',
};

export const CHALLENGE_B: ChallengeDef = {
  id: 'B',
  tabLabel: 'STUDIO B',
  title: 'SMALL RECORDING STUDIO',
  scene:
    'Vocal microphone · electric guitar into a DI box · audio interface · computer · headphones · two powered monitors · MIDI controller · wall power plus a DC supply for the interface.',
  unit: CHALLENGE_B_UNIT,
  stages: [
    {
      kind: 'picks',
      title: 'SIGNAL PATH',
      intro:
        'Route the studio: for each connection, pick what travels, then the cable. For the monitor feed, choose between a balanced and an unbalanced cable, and be ready to say why.',
      picks: B_PICKS,
    },
    B_DATA,
    B_FAULTS,
  ],
  doneText:
    'STUDIO B routed, data and control flowing the right way, and both planted faults caught — challenge complete.',
};

/** Lesson takeaway (LessonBanner idiom). */
export const L11_LESSON =
  'A system is cabled correctly when you can say, for every connection, what travels, on which cable, and in which direction. Power and signal stay separate, amplifiers are powered up last and down first, and “it fits” is never the reason for a choice.';
