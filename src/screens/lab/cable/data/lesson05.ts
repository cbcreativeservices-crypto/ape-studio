/**
 * lesson05 data — "Loudspeaker Connections" (owner spec §5.5).
 * Pure data, zero React. EVERY factual claim below is derived verbatim-
 * faithfully from the verified connector records:
 *   connectors.speaker.ts (speakon_nl2, speakon_nl4, binding_post, banana,
 *   bare_wire, ts_speaker_legacy), connectors.analog.ts (xlr3, ts_quarter),
 *   connectors.power.ts (mains_wall, iec_c13_c14, powercon_xx,
 *   powercon_true1) — no new connector facts are authored here.
 */
import type { ConnectorId } from '../cableTypes';

// ─────────────────────────────────────────────────────────────────────────────
// (a) The four different connections around loudspeakers

export type SpeakerConnection = {
  id: string;
  title: string;
  /** What travels through this connection. */
  travels: string;
  /** Which connector families serve it (record typicalSources/Destinations). */
  servedBy: string;
  /** Misconception-correcting detail, record-derived. */
  detail: string;
};

export const FOUR_CONNECTIONS: SpeakerConnection[] = [
  {
    id: 'line_to_powered',
    title: 'LINE-LEVEL OUT → POWERED LOUDSPEAKER',
    travels: 'Line-level audio — the mixer’s working level. The amplifier is inside the cabinet, after its input.',
    // xlr3.typicalDestinations: 'Powered loudspeaker inputs';
    // speakon_nl2.commonMistakes: 'a line-level feed to a POWERED loudspeaker (typically XLR)'.
    servedBy: 'Typically XLR — a powered loudspeaker input normally takes a balanced line-level signal.',
    // speakon_nl2.limitations: 'Carries amplifier output only — it is not how a
    // line-level feed reaches a powered loudspeaker.'
    detail:
      'This is a signal connection, not a loudspeaker-cable connection. A speakON-style lead carries amplifier output only — it is not how a line-level feed reaches a powered loudspeaker.',
  },
  {
    id: 'amp_to_passive',
    title: 'AMPLIFIER OUT → PASSIVE LOUDSPEAKER',
    travels: 'Loudspeaker-level audio — a power amplifier’s output, with real current behind it.',
    // typicalSources/Destinations across all six speaker records.
    servedBy: 'speakON-style 2-pole and 4-pole · binding posts · banana plugs · bare wire · legacy 1/4-inch TS.',
    // speakon_nl2.commonMistakes, quote-faithful.
    detail:
      'A passive cabinet has no amplifier of its own. An amplifier output driven into a line-level input risks damaging that input; a line-level signal into a passive loudspeaker produces almost nothing.',
  },
  {
    id: 'speaker_cable',
    title: 'THE LOUDSPEAKER CABLE ITSELF',
    travels: 'The amplifier’s output current, between the amplifier and the cabinet.',
    // speakon_nl2/nl4 constructionNote ('two-conductor or four-conductor').
    servedBy: 'Two or more heavier unshielded conductors, sized for the current, the run length and the load.',
    // speakon_nl2.constructionNote, quote-faithful.
    detail:
      'Never use shielded instrument or microphone cable here; its conductors are too small. The connector cannot stop this mistake: a speakON-style shell can be fitted to the wrong cable, so always check the cable itself and never judge it by the plug.',
  },
  {
    id: 'powered_ac',
    title: 'POWERED LOUDSPEAKER → AC POWER',
    travels: 'AC power — wall power. It runs the cabinet, and it is dangerous to handle carelessly.',
    // mains_wall / iec_c13_c14 / powercon_xx / powercon_true1
    // typicalDestinations all list powered loudspeakers.
    servedBy:
      'A detachable power cord (cordset) with your region’s wall plug on one end. The other end fits the cabinet’s power inlet — IEC C13/C14, or a locking powerCON-family / TRUE1 inlet.',
    // speakon safety caution + notInterchangeableWith consequence, quote-faithful.
    detail:
      'Signal input and power input are SEPARATE connections on a powered loudspeaker. A speakON-style connector carries loudspeaker output only — it is never an AC power connector; its twist lock looks like the one on some power connectors, but the two connectors are never interchangeable, and no adapter between them is ever acceptable.',
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// (b) Connector-card browser — the six verified speaker records

export type SpeakerConnectorChip = {
  id: ConnectorId;
  /** Short chip label; the full displayName renders on the ConnectorCard. */
  chip: string;
};

export const SPEAKER_CONNECTORS: SpeakerConnectorChip[] = [
  { id: 'speakon_nl2', chip: 'SPEAKON-STYLE 2-POLE' },
  { id: 'speakon_nl4', chip: 'SPEAKON-STYLE 4-POLE' },
  { id: 'binding_post', chip: 'BINDING POST' },
  { id: 'banana', chip: 'BANANA PLUG' },
  { id: 'bare_wire', chip: 'BARE WIRE' },
  { id: 'ts_speaker_legacy', chip: 'LEGACY 1/4-INCH TS' },
];

// ─────────────────────────────────────────────────────────────────────────────
// (c) Instrument cable vs loudspeaker cable — all cells from the ts_quarter
//     and ts_speaker_legacy records (constructionNote, notInterchangeableWith,
//     basicTest).

export type CompareRow = {
  label: string;
  instrument: string;
  speaker: string;
};

export const CABLE_COMPARE_ROWS: CompareRow[] = [
  {
    label: 'THE PLUG',
    instrument: '1/4-inch TS',
    speaker: 'The same 1/4-inch TS plug',
  },
  {
    label: 'INSIDE THE JACKET',
    instrument: 'One small-gauge conductor inside a shield',
    speaker: 'Two heavier unshielded conductors',
  },
  {
    label: 'BUILT TO MOVE',
    instrument: 'A tiny high-impedance instrument signal, with little added noise',
    speaker: 'Amplifier current to a passive cabinet',
  },
  {
    label: 'ON THE WRONG JOB',
    instrument:
      'On a loudspeaker run it loses power in its small conductor and can get hot at higher power. The cable can fail, and that can put the amplifier at risk.',
    speaker: 'On an instrument it picks up hum and buzz, because it has no shield. That is noise, not damage.',
  },
];

/** ts_speaker_legacy.basicTest / ts_quarter.basicTest, quote-faithful. */
export const CABLE_COMPARE_NOTE =
  'A continuity test cannot tell instrument cable from loudspeaker cable — read the jacket printing or inspect the construction at a connector.';

// ─────────────────────────────────────────────────────────────────────────────
// (d) Routing picks — the lesson's knowledge check (unit gate)

export type RoutingOption = {
  id: string;
  label: string;
};

export type RoutingScenario = {
  id: string;
  from: string;
  to: string;
  options: RoutingOption[];
  correct: string;
  /** Alternatives accepted as also-defensible (tri-state verdict). */
  accept?: string[];
  /** Shown on a correct pick — record-derived. */
  explain: string;
  /** Shown on an accepted pick (falls back to explain). */
  acceptExplain?: string;
  /** Shown on a wrong pick — retry stays open. */
  wrongHint: string;
};

export const ROUTING_SCENARIOS: RoutingScenario[] = [
  {
    id: 'mixer_powered',
    from: 'Mixer',
    to: 'Powered loudspeaker',
    options: [
      { id: 'line_xlr', label: 'LINE LEVEL — balanced cable (typically XLR)' },
      { id: 'spk_lead', label: 'SPEAKER LEVEL — speakON-style loudspeaker cable' },
      { id: 'inst_cable', label: 'INSTRUMENT — shielded 1/4-inch instrument cable' },
      { id: 'mains_cord', label: 'AC POWER — power cordset' },
    ],
    correct: 'line_xlr',
    // speakon_nl2.commonMistakes + limitations; xlr3.typicalDestinations.
    explain:
      'A powered loudspeaker has its amplifier inside the cabinet, so its signal input takes line-level audio — typically on XLR. A speakON-style cable carries amplifier output only; it is not how a line-level feed reaches a powered loudspeaker. The cabinet’s power arrives separately, on its own AC power connection.',
    wrongHint:
      'The amplifier is INSIDE this cabinet. Think about what its SIGNAL input needs — its power arrives on a different connection entirely.',
  },
  {
    id: 'mixer_amp',
    from: 'Mixer',
    to: 'Power amplifier',
    options: [
      { id: 'line_bal', label: 'LINE LEVEL — balanced cable into the amplifier input' },
      { id: 'spk_lead', label: 'SPEAKER LEVEL — speakON-style loudspeaker cable' },
      { id: 'bare_pair', label: 'SPEAKER LEVEL — bare-wire pair into binding posts' },
      { id: 'mains_cord', label: 'AC POWER — power cordset' },
    ],
    correct: 'line_bal',
    // xlr3.typicalDestinations ('Amplifier and processor inputs');
    // speakon_nl2.commonMistakes (amp output into line input risks damage).
    explain:
      'An amplifier input takes a line-level signal: the mixer feeds the amplifier at line level, and the amplifier raises it to loudspeaker level at its OUTPUT terminals. Never connect it the other way: an amplifier output driven into a line-level input risks damaging that input.',
    wrongHint:
      'Loudspeaker level is what LEAVES this device — what arrives at its input is still the mixer’s working level.',
  },
  {
    id: 'amp_passive',
    from: 'Power amplifier',
    to: 'Passive loudspeaker (full-range)',
    options: [
      { id: 'nl2_lead', label: 'SPEAKER LEVEL — loudspeaker cable, 2-pole speakON-style' },
      { id: 'nl4_full', label: 'SPEAKER LEVEL — 4-pole speakON-style lead, full-range on circuit 1' },
      { id: 'inst_cable', label: 'INSTRUMENT — shielded 1/4-inch instrument cable' },
      { id: 'line_xlr', label: 'LINE LEVEL — balanced XLR cable' },
    ],
    correct: 'nl2_lead',
    accept: ['nl4_full'],
    // speakon_nl2: pinout roles, hotPlug rationale ('NOT FOR INTERRUPTING
    // CURRENT'), locking.howToConfirm — quote-faithful.
    explain:
      'Amplifier output travels over loudspeaker cable — heavier unshielded conductors — with amplifier + on 1+ and − on 1−. Mute or power down before connecting or disconnecting: no speakON-style connector is rated to be connected or disconnected while the amplifier is driving the loudspeaker. Then insert it fully, twist clockwise until it stops with a positive click, and confirm the lock: a firm tug should not pull it straight out. Stay muted or powered down until the lock is confirmed.',
    // speakon_nl4 full_range_1ch pinout + speakon_nl2.notInterchangeableWith
    // (2-pole mates with 4-pole chassis, circuit 1 only).
    acceptExplain:
      'Also correct in the field: a 4-pole lead serves a full-range cabinet on circuit 1 (1+/1−), and 2-pole cable connectors even mate with 4-pole chassis connectors, engaging circuit 1 only. The same rules hold: mute or power down first — no speakON-style connector is rated to be connected or disconnected while the amplifier is driving the loudspeaker — then insert, twist to the positive click, and confirm the lock with a firm tug while the line is still muted or powered down.',
    wrongHint:
      'A passive cabinet needs the amplifier’s output, over cable built for that current — two heavier unshielded conductors, not a shielded signal cable.',
  },
  {
    id: 'amp_biamp',
    from: 'Power amplifier (two channels)',
    to: 'Bi-amplified passive loudspeaker',
    options: [
      { id: 'nl4_biamp', label: 'SPEAKER LEVEL — 4-pole speakON-style lead, both circuits wired' },
      { id: 'nl2_lead', label: 'SPEAKER LEVEL — 2-pole speakON-style lead' },
      { id: 'two_xlr', label: 'LINE LEVEL — two balanced XLR cables' },
      { id: 'two_inst', label: 'INSTRUMENT — two shielded instrument cables' },
    ],
    correct: 'nl4_biamp',
    // speakon_nl4 biamp_2ch pinout (equipment-dependent) + verifyAgainst,
    // and speakon_nl2.notInterchangeableWith consequence — quote-faithful.
    explain:
      'In bi-amp mode the crossover comes BEFORE the amplifier: it splits the signal into low and high bands and feeds each band to its own amp channel. The cabinet then takes those two channels in one 4-pole lead: circuit 1 on 1+/1−, circuit 2 on 2+/2−. Which driver section is on which circuit varies by model and system. Read it from the loudspeaker documentation; never assume. A 2-pole lead engages circuit 1 only: one driver section plays, the other stays silent. In bi-amp mode, no crossover inside the cabinet protects the drivers, so if circuit 1 is the high-frequency (HF) section, a full-range feed down that lead can damage it — check the pinout.',
    wrongHint:
      'Two amplifier channels must reach this cabinet down one lead. Count the circuits the lead has to carry — a 2-pole connector carries exactly one.',
  },
  {
    id: 'powered_ac',
    from: 'Powered loudspeaker',
    to: 'AC power',
    options: [
      { id: 'mains_cord', label: 'AC POWER — the cabinet’s power cordset, matched to its inlet' },
      { id: 'spk_lead', label: 'SPEAKER LEVEL — speakON-style loudspeaker cable' },
      { id: 'adapter', label: 'AC POWER — an adapter from a speakON-style lead to the power inlet' },
      { id: 'line_xlr', label: 'LINE LEVEL — balanced XLR cable' },
    ],
    correct: 'mains_cord',
    // iec_c13_c14 / powercon records (de-energize first) + speakon safety
    // caution and adapter consequence — quote-faithful.
    explain:
      'The cabinet has its own separate AC power connection: a cordset matched to its inlet (IEC C13/C14 or a locking powerCON-family inlet). Always connect it de-energized (with the power off). A speakON-style connector carries loudspeaker output only: it is never an AC power connector, and no adapter between loudspeaker and AC power connections is ever acceptable.',
    wrongHint:
      'This is the POWER side of the cabinet. Signal and power are two separate connections on a powered loudspeaker — and loudspeaker connectors never carry AC power.',
  },
];

/** Lesson takeaway (LessonBanner idiom). */
export const L05_LESSON =
  'Line level into a powered cabinet, amplifier output into a passive one, the loudspeaker cable that carries it, and the AC power that runs the cabinet are four different connections. The connector never guarantees the cable behind it. Check what each cable carries, confirm the lock while the line is de-energized (power off), and never use a loudspeaker connector for AC power or an AC power connector for a loudspeaker.';
