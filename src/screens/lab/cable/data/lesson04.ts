/**
 * lesson04 data — "Same Plug, Different Job" (owner spec §5.4).
 * The lab's major look-alike demonstration: ten comparisons of connections
 * that physically mate (or look near-identical) yet do different work.
 *
 * FACT SOURCE DISCIPLINE (owner mandate 2026-08-15): every `why` and
 * `consequence` below is quote-faithful to — or a proportionate condensation
 * of — the corresponding VERIFIED connector records:
 *   connectors.analog.ts   (xlr3, ts_quarter, trs_quarter, rca)
 *   connectors.speaker.ts  (ts_speaker_legacy)
 *   connectors.digital.ts  (usb_c, ethernet_8p8c, bnc, toslink)
 *   connectors.power.ts    (powercon_xx, powercon_true1)
 * primarily their notInterchangeableWith / limitations / constructionNote
 * fields. Nothing here is authored as a new factual claim. Consequences stay
 * technically proportionate — never dramatized (§5.4).
 *
 * ANSWER KEY: 'yes' is never correct. 'depends' is correct ONLY where the
 * records themselves say the physical parts serve either job and the
 * ASSIGNMENT/format must match (TRS three-way; TOSLINK S/PDIF vs ADAT —
 * "Configuration, not cabling, is the fix"). Everything else is 'no'.
 *
 * Pure data, zero React.
 */

export type InterchangeAnswer = 'no' | 'depends';

export type PlugComparison = {
  id: string;
  aLabel: string;
  bLabel: string;
  /** Third side — used only by the TRS three-way comparison. */
  cLabel?: string;
  /** One line on why the sides look alike (record-derived). */
  sameLooks: string;
  /** The question posed for every comparison. */
  question: string;
  answer: InterchangeAnswer;
  /** Why the answer is what it is — derived from the records' fields. */
  why: string;
  /**
   * Set when the swap works in ONE direction only (R3-CB-02): a 110/120/75-ohm
   * digital or data cable carries analog audio fine, but not the reverse. The
   * answer stays 'no' (not interchangeable); this line keeps the "no" honest.
   */
  oneWay?: string;
  /** The technically honest result of choosing wrong — record-derived. */
  consequence: string;
};

export const PLUG_COMPARISONS: PlugComparison[] = [
  {
    id: 'ts_instrument_vs_speaker',
    aLabel: '1/4-inch TS instrument cable',
    bLabel: '1/4-inch TS speaker cable',
    sameLooks:
      'The plugs are identical; the cables are not — the jacket printing and the construction are what tell them apart.',
    question: 'Interchangeable?',
    answer: 'no',
    why:
      'Instrument cable is one small shielded conductor for instrument-level signal; speaker cable is two heavier unshielded conductors for amplifier current. Many amplifiers and cabinets use TS jacks for the speaker link — most guitar and bass amps still do — so both cables turn up in the field.',
    consequence:
      'An instrument cable carrying loudspeaker current can heat up, lose level, and fail. With some amplifier designs, a failed loudspeaker line can also damage equipment. A speaker cable used for an instrument picks up hum and noise because it has no shield.',
  },
  {
    id: 'xlr_analog_vs_aes3',
    aLabel: 'XLR analog microphone cable',
    bLabel: 'XLR AES3 digital cable',
    sameLooks:
      'The same 3-pin XLR shell serves several different jobs — the connector alone does not identify the signal.',
    question: 'Interchangeable?',
    answer: 'no',
    why:
      'Same connector, different cable: AES3 digital audio is specified for 110-ohm balanced digital cable, not analog microphone cable.',
    oneWay: 'One way only: the digital cable can do the analog job, not the reverse.',
    consequence:
      'With an analog mic cable on a long AES3 run, the signal can drop out now and then, or the receiver may not lock onto it at all. The link is unreliable, but no equipment is damaged.',
  },
  {
    id: 'xlr_mic_vs_dmx',
    aLabel: 'XLR analog microphone line',
    bLabel: 'XLR-shell DMX lighting control line',
    sameLooks:
      'Some lighting fixtures use XLR-shell connectors, so audio and lighting lines can physically mate.',
    question: 'Interchangeable?',
    answer: 'no',
    why:
      'Lighting control (DMX512) specifies 120-ohm data cable, and it carries control data, not audio. The shell looks the same, but the job is different.',
    oneWay: 'One way only: the 120-ohm data cable can do the analog mic job, not the reverse.',
    consequence:
      'Microphone cable in a DMX line can make the lights flicker or behave erratically. Audio gear patched into a control line will not work and can disrupt the control network — and if the audio line carries +48 V phantom power, it can damage lighting-control electronics. Verify what a line carries before connecting.',
  },
  {
    id: 'rca_analog_vs_spdif',
    aLabel: 'RCA analog interconnect',
    bLabel: 'RCA coaxial S/PDIF digital cable',
    sameLooks:
      'The plugs are identical, but the cable specifications differ. The connector does not tell you what kind of cable is behind it.',
    question: 'Interchangeable?',
    answer: 'no',
    why:
      'S/PDIF is specified as a 75-ohm digital interface; ordinary analog interconnects are also coaxial, but they are not built to a set impedance.',
    oneWay: 'One way only: the digital cable can do the analog job, not the reverse.',
    consequence:
      'Short analog cables often appear to work; on longer or borderline runs, the signal drops out or the receiver fails to lock onto it. The link is unreliable, but nothing is damaged. Use a true 75-ohm cable for digital.',
  },
  {
    id: 'bnc_50_vs_75',
    aLabel: '50-ohm BNC cable',
    bLabel: '75-ohm BNC cable',
    sameLooks:
      '50-ohm and 75-ohm cables and connectors look nearly identical — the printing on the jacket and the datasheet are what tell them apart.',
    question: 'Interchangeable?',
    answer: 'no',
    why:
      'Both families mate mechanically; the impedance difference is invisible from outside — and a continuity tester cannot measure it.',
    consequence:
      'An impedance mismatch bounces part of the signal back along the cable (reflections) — on long runs or marginal equipment that means unstable clocking or an unreliable signal, not equipment damage. Match the impedance the system specifies.',
  },
  {
    id: 'trs_three_jobs',
    aLabel: 'TRS balanced mono line',
    bLabel: 'TRS unbalanced stereo lead',
    cLabel: 'TRS insert cable (send/return)',
    sameLooks:
      'The same connector is used for balanced mono, unbalanced stereo, and inserts. The three contacts do not tell you which of those jobs a jack does.',
    question: 'Interchangeable?',
    answer: 'depends',
    why:
      'These are all TRS cables — balanced and stereo uses share the same two-conductors-plus-shield construction. The construction cannot tell you which job the cable is doing; the equipment on each end decides, so both ends must be set up for the same job.',
    consequence:
      'A balanced source patched into an insert lands on a send/return pair instead of an input: the channel goes silent or the signal ends up in the wrong place. A stereo source into a balanced mono input arrives as left minus right, so sounds panned to the center mostly cancel. The audio is thin and hollow, with vocals and bass nearly missing. The connection is wrong, but nothing is damaged.',
  },
  {
    id: 'usbc_charge_vs_full',
    aLabel: 'USB-C charge-only or USB 2.0-only cable',
    bLabel: 'USB-C full-featured cable',
    sameLooks:
      'Two USB-C cables that look identical can differ in data speed, power rating, and support for alternate modes (carrying other signals, such as video).',
    question: 'Interchangeable?',
    answer: 'no',
    why:
      'The plug is the same, but a charge-only or USB 2.0-only cable has fewer wires inside: the high-speed pairs, or even all the data pairs, are missing. Every cable has its own specification, so check it before you rely on it.',
    consequence:
      'The link falls back to whatever the cable supports — low speed or power-only. You may lose the data or get a lower speed, but nothing is damaged. The negotiation protects the equipment as long as the cable reports its rating correctly, which is one more reason to buy certified cables.',
  },
  {
    id: 'eth_8p8c_protocols',
    aLabel: 'Audio-over-IP network port (e.g. Dante)',
    bLabel: 'Digital-snake port (e.g. AES50), or a plain office LAN port',
    sameLooks:
      'Audio-over-IP systems, digital-snake protocols, and plain office networking all use the same 8P8C modular plug.',
    question: 'Interchangeable?',
    answer: 'no',
    why:
      'The connector proves nothing about the protocol: many systems use this connection, and the shell cannot tell you which one a port speaks. Matching ports do not mean compatible equipment.',
    consequence:
      'When the protocols do not match, the link may show activity yet pass no usable audio, or it may fail entirely. Identify ports from labels and documentation, not shape.',
  },
  {
    id: 'toslink_spdif_vs_adat',
    aLabel: 'Optical S/PDIF connection (stereo)',
    bLabel: 'ADAT optical connection (multichannel)',
    sameLooks:
      'Two different digital audio protocols share the same connector and fiber.',
    question: 'Interchangeable?',
    answer: 'depends',
    why:
      'The fiber and connector serve either job — the port does not identify the protocol. Optical S/PDIF and ADAT are different, incompatible formats, so whether the connection works depends on both devices being set to the same one.',
    consequence:
      'With the two ends set to different formats, the receiver cannot decode the signal. Most equipment mutes, but some puts out noise instead, so keep monitor levels down until both ends are set to the same format. To fix it, change the format setting, not the cable.',
  },
  {
    id: 'powercon_xx_vs_true1',
    aLabel: 'powerCON (20 A family)',
    bLabel: 'powerCON TRUE1',
    sameLooks:
      'The names are related and both have similar locking shells for stage power, but they are physically different connector families that do not mate with each other.',
    question: 'Interchangeable?',
    answer: 'no',
    why:
      'TRUE1 is a separate connector family with a different shape and keying, despite the related name. The two also differ under load. The original family has no breaking capacity (it is not rated to switch a live load) and must never be connected or disconnected under load. A TRUE1-style coupler has breaking capacity only if that exact model is certified for it, so never assume it from the shape.',
    consequence:
      'They do not mate. Treat them as two different connectors, not two versions of the same one. The correct mating part is the only fix.',
  },
];
