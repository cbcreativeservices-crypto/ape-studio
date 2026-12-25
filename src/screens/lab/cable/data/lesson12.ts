/**
 * lesson12 data — "Final Knowledge Check" (owner spec §5.12).
 * Two question banks rendered with the foundations CheckQuestion primitive:
 *   • FINAL_QUESTIONS (general, 10) — ONE completion unit (FINAL_UNIT,
 *     cableTypes.ts) marked only when ALL ten are solved.
 *   • SAFETY_QUESTIONS (critical safety, 7) — EACH marks its OWN persisted
 *     unit from SAFETY_UNITS (cableTypes.ts) on solve, so af_cables is
 *     structurally incapable of completing until every safety question has
 *     been answered correctly (owner required-correct mandate; CheckQuestion
 *     is retry-until-correct by design).
 *
 * Pure data, zero React. SAFETY-CRITICAL CONTENT AREA: every question and
 * reveal below is derived from the VERIFIED connector records
 * (data/connectors.*.ts) — the source record id is noted per question; no new
 * factual claims are authored in this file.
 */

/** One CheckQuestion-shaped item (structurally compatible with the
 *  foundations CheckSpec — kept local so this file stays pure data). */
export type FinalCheckItem = {
  id: string;
  question: string;
  options: string[];
  correctIdx: number;

  /** A wrong option's own reason, by authored index (CheckSpec.why; phase 2). */

  why?: Record<number, string>;
  /** Shown after the correct answer — the teaching moment. */
  reveal: string;
  /** Gentle nudge after a wrong pick (stays until solved). */
  wrongHint?: string;
};

/** A critical-safety item: also names the af_cables completion unit it clears
 *  on solve. Unit ids mirror SAFETY_UNITS in cableTypes.ts EXACTLY, in the
 *  same order. */
export type SafetyCheckItem = FinalCheckItem & {
  unit: string;
};

// ─────────────────────────────────────────────────────────────────────────────
// BANK 1 — GENERAL (10). All solved → FINAL_UNIT.

export const FINAL_QUESTIONS: FinalCheckItem[] = [
  // 1 · visual ID by description — from bnc (locking method + howToConfirm).
  {
    id: 'q_id_bayonet',
    question:
      'A connector goes on with a push, then a quarter turn of its locking collar until the bayonet pins seat in their slots. Which connector is this?',
    options: ['3-pin XLR', 'speakON-style 4-pole', 'BNC', 'RCA (phono)'],
    correctIdx: 2,
    why: {
      0: 'XLR pushes straight in and clicks with a latch. No turning collar.',
      1: 'A speakON-style plug twists the whole body to lock; it has no separate bayonet collar.',
      3: 'RCA just pushes on and is held by friction. Nothing turns or locks.',
    },
    reveal:
      'That is the BNC bayonet. Push it on and give the collar a quarter turn until it stops. Then pull back gently to check it: a seated BNC does not come off without twisting. speakON-style connectors also twist, but it is the whole body that turns to a click; the quarter-turn bayonet collar is the BNC signature.',
    wrongHint: 'Only one of these locks with a quarter-turn BAYONET collar.',
  },
  // 2 · source→destination routing — from speakon_nl2 (commonMistakes: powered
  //     vs passive) + lesson01 mixer_powered pair.
  {
    id: 'q_route_powered_speaker',
    question: 'A mixer output feeds a POWERED loudspeaker. Which connection carries that feed?',
    options: [
      'A speakON-style loudspeaker cable from a power amplifier',
      'A balanced line-level cable — typically XLR',
      'An instrument cable, since the plugs fit',
      'No signal cable — the power cord carries the audio too',
    ],
    correctIdx: 1,
    why: {
      0: 'A powered speaker has its own amplifier inside; it takes a line-level feed, not speaker level.',
      2: 'Instrument cable is for tiny unbalanced signals. Plugs that fit are not a reason to use it.',
      3: 'The power cord only powers the speaker’s amplifier. It never carries the audio.',
    },
    reveal:
      'A powered loudspeaker amplifies INSIDE the cabinet, so the mixer sends it a line-level feed — typically XLR. Its power arrives separately, on a power cable: two connections, two different things traveling. An amplifier output into a PASSIVE loudspeaker is a different connection, and the two are not interchangeable.',
    wrongHint: 'The amplifier is INSIDE a powered loudspeaker — what level must reach it?',
  },
  // 3 · internal construction — from ts_quarter / ts_speaker_legacy
  //     constructionNote (instrument vs speaker cable construction).
  {
    id: 'q_construction_speaker_cable',
    question: 'Inside the jacket of a proper loudspeaker cable you would find:',
    options: [
      'A shielded twisted pair with an overall screen',
      'One small-gauge conductor inside a shield',
      'A light-carrying fiber inside cladding',
      'Two heavier unshielded conductors sized for amplifier current',
    ],
    correctIdx: 3,
    why: {
      0: 'A shielded twisted pair is built for small signals like a mic’s.',
      1: 'One small conductor in a shield is instrument cable.',
      2: 'Fiber carries light, for data. A loudspeaker needs electrical current.',
    },
    reveal:
      'Loudspeaker cable is two heavier unshielded conductors sized for the current, the run length and the load. The single small-gauge shielded conductor is instrument cable. The same TS plug can be on either one, so identify a cable by its jacket printing and construction, never by its plug.',
    wrongHint: 'Amplifier current needs large conductors; a shield is for small signals.',
  },
  // 4 · balanced vs unbalanced — from trs_quarter (limitations, safety caution,
  //     commonMistakes: "assuming TRS means balanced").
  {
    id: 'q_balanced_trs_proof',
    question: 'A cable has 1/4-inch TRS plugs. What does that tell you about whether the connection is balanced?',
    options: [
      'Nothing by itself — the equipment decides what TRS carries',
      'TRS always means balanced',
      'TRS always means stereo',
      'TRS proves the cable is shielded twisted pair',
    ],
    correctIdx: 0,
    why: {
      1: 'Balanced is one of TRS’s jobs, not the only one.',
      2: 'Stereo is one of TRS’s jobs, not the only one.',
      3: 'The plug never proves what kind of cable is behind it.',
    },
    reveal:
      'The same three contacts can do three different jobs — balanced mono, unbalanced stereo, or an insert (send and return) — and counting them does not tell you which. Identify the jack’s job before patching; a plug that fits proves nothing.',
    wrongHint: '“Assuming a TRS plug means balanced” is one of the classic mistakes this lab corrects.',
  },
  // 5 · signal vs speaker vs power levels — from combo_xlr_trs
  //     (notInterchangeableWith ts_speaker_legacy + safety caution).
  {
    id: 'q_levels_amp_into_input',
    question: 'A power amplifier’s speaker output is patched into a mixer’s line input by mistake. What can happen?',
    options: [
      'Nothing — the input pads it down automatically',
      'The mixer just plays louder than intended',
      'Speaker-level voltage can overdrive and damage the input',
      'It cannot happen, because the plugs will not fit',
    ],
    correctIdx: 2,
    why: {
      0: 'A line input expects about a volt; a speaker output can swing tens of volts, and well over 100 V on a large amplifier. A pad is not automatic.',
      1: 'Louder is the mild outcome. Think about what tens of volts, or over 100 V from a big amplifier, do to a line input.',
      3: 'Many speaker outputs and line inputs share the same 1/4-inch plug.',
    },
    reveal:
      'Never patch amplifier outputs into inputs. The plugs CAN fit — a speaker cable with a TS plug seats in a combo input’s 1/4-inch path — and speaker-level signals are far above what an input expects. This is one of the wrong patches in this lab that can damage equipment.',
    wrongHint: 'Put these in order, weakest first: line level, loudspeaker level, AC power. Which one does a line input expect, and which one did it get?',
  },
  // 6 · connector vs protocol — from ethernet_8p8c (limitations,
  //     notInterchangeableWith: different protocol on the same connector).
  {
    id: 'q_protocol_matching_ports',
    question: 'Two devices both have 8P8C (Ethernet-style) network ports. Are they compatible with each other?',
    options: [
      'Yes — matching ports prove compatible equipment',
      'Not proven — many systems share that plug; the protocol decides',
      'Yes, as long as the cable is a high enough category',
      'Only if both ends use locking shells',
    ],
    correctIdx: 1,
    why: {
      0: 'The same plug serves audio networks, digital snakes and office networking.',
      2: 'Cable category is about speed, not about which system each device speaks.',
      3: 'A locking shell holds the plug in; it says nothing about compatibility.',
    },
    reveal:
      'The connector proves NOTHING about the protocol. Identify ports from labels and documentation, not shape — a mismatched link can even show activity yet pass no usable audio.',
    wrongHint: 'The lab’s digital rule: connectors are not protocols.',
  },
  // 7 · inspection judgment — from ethernet_8p8c (locking.howToConfirm +
  //     commonMistakes: "ignoring a snapped latch tab").
  {
    id: 'q_inspect_latch_tab',
    question: 'A network cable’s latch tab has snapped off, but the plug still seats in the jack and passes signal. What should you do with the cable?',
    options: [
      'Keep it in service — it still passes signal',
      'Tape the plug into the jack',
      'Replace it only after audio actually drops out',
      'Retire it — the plug still seats but WILL work loose',
    ],
    correctIdx: 3,
    why: {
      0: 'It works today, but without its latch the plug will work loose under tension.',
      1: 'Tape is not a latch. It hides the damage and still comes loose.',
      2: 'Waiting until it drops out means the failure happens during the show.',
    },
    reveal:
      'A plug with a snapped-off tab still seats, but it WILL work loose. Retire it. When you inspect a cable, think about what a fault will do in use, not only whether signal passes on the bench.',
    wrongHint: 'Ask what the latch DOES for a cable in service.',
  },
  // 8 · troubleshooting from symptoms — from trs_quarter
  //     (notInterchangeableWith: stereo TRS source into balanced mono input).
  {
    id: 'q_symptom_thin_hollow',
    question:
      'A stereo TRS source was patched into a balanced mono TRS input. The music sounds thin and hollow, with the vocal nearly missing. Why?',
    options: [
      'The input keeps L minus R, so the center cancels',
      'The cable has a broken shield',
      'Phantom power is muting the vocal',
      'The input is padding the signal down',
    ],
    correctIdx: 0,
    why: {
      1: 'A broken shield adds hum and buzz; it does not remove the center of the mix.',
      2: 'Phantom power is DC. It does not take away one part of the music.',
      3: 'A pad lowers everything evenly; it would not make the vocal vanish.',
    },
    reveal:
      'Left lands on the + leg and right on the − leg, and a balanced input hears L minus R: center-panned content — vocals, bass — largely cancels. The connection is wrong, but nothing is damaged.',
    wrongHint: 'The symptom is CENTER content missing. What arithmetic does a balanced input perform on its two legs?',
  },
  // 9 · contact-role tracing — from xlr3 (balanced_analog pinout).
  {
    id: 'q_trace_xlr_hot',
    question: 'On a balanced analog XLR connection, which pin carries the non-inverting (“hot”) leg of the signal?',
    options: ['Pin 1', 'Pin 3', 'Pin 2', 'The connector shell'],
    correctIdx: 2,
    why: {
      0: 'Pin 1 is the shield or ground, not a signal leg.',
      1: 'Pin 3 carries the other leg, the inverted (“cold”) one.',
      3: 'The shell is not a signal contact.',
    },
    reveal:
      'Pin 2 is signal + (non-inverting, “hot”), pin 3 is signal − (inverting, “cold”), and pin 1 connects the cable shield to ground in the equipment.',
    wrongHint: 'Pin 1 is the shield — the signal pair lives on the other two pins.',
  },
  // 10 · same plug, different job — from ts_quarter constructionNote +
  //      notInterchangeableWith ts_speaker_legacy.
  {
    id: 'q_same_plug_ts',
    question:
      'Two cables wear identical 1/4-inch TS plugs — one is an instrument cable, one is a speaker cable. What tells you which is which?',
    options: [
      'The plug — speaker plugs are slightly larger',
      'The jacket printing and the construction inside',
      'Nothing — either cable does either job',
      'The color of the plastic boot',
    ],
    correctIdx: 1,
    why: {
      0: 'Both use the same standard 1/4-inch plug; there is no size difference.',
      2: 'Lesson 4 showed why the two are not interchangeable: very different insides.',
      3: 'Boot color is a maker’s choice, not a marking of the cable type.',
    },
    reveal:
      'The plug does not define the cable. Instrument cable is a small shielded conductor for tiny signals; speaker cable is two heavier unshielded conductors for amplifier current. An instrument cable used for a loudspeaker is unreliable under load and can put the amplifier at risk. A speaker cable used for an instrument picks up hum, because it has no shield.',
    wrongHint: 'The lab’s central principle: shape is not proof.',
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// BANK 2 — CRITICAL SAFETY (7). Each marks its OWN unit (SAFETY_UNITS order).

export const SAFETY_QUESTIONS: SafetyCheckItem[] = [
  // q_safety_ground_lift — from mains_wall (commonMistakes: ground pin /
  // ground-lift adapter; contacts note on the earth pin).
  {
    unit: 'q_safety_ground_lift',
    id: 'q_safety_ground_lift',
    question: 'A system hums, and someone offers a ground-lift (“cheater”) adapter to fix it. The correct response:',
    options: [
      'Use it — that is what those adapters are for',
      'Use it on one piece of equipment only',
      'Use it during the show, then remove it',
      'Never — fix hum on the signal side; keep the ground',
    ],
    correctIdx: 3,
    why: {
      0: 'These adapters exist for other jobs. Defeating the ground to stop hum is never one of them.',
      1: 'One lifted ground is enough to leave that chassis without protection.',
      2: 'A show is exactly when a fault and a shock would do the most harm.',
    },
    reveal:
      'The ground pin is what keeps a fault from energizing the equipment chassis — it is never removed, bent back, or adapted away. Hum is solved on the signal side (isolation transformers, proper grounding practice), never by defeating the safety ground.',
    wrongHint: 'What does the safety ground protect — the sound, or the people touching the equipment?',
  },
  // q_safety_damaged_cord — from mains_wall (commonMistakes: damaged cord) +
  // iec_c13_c14 (advantages: replaced whole, never repaired inline).
  {
    unit: 'q_safety_damaged_cord',
    id: 'q_safety_damaged_cord',
    question: 'A power cord has a cracked jacket with inner conductors showing, but the equipment still powers up. What happens to that cord?',
    options: [
      'Take it out of service now — damaged cords are never taped',
      'Tape the damaged section and keep using it',
      'Downgrade it to low-power equipment only',
      'Keep it as an emergency spare',
    ],
    correctIdx: 0,
    why: {
      1: 'Tape does not restore insulation. Exposed conductors mean the cord is done.',
      2: 'Less current does not make exposed conductors safe to touch.',
      3: 'An emergency spare that can shock is not a spare.',
    },
    reveal:
      'Take any cord with a cracked jacket, exposed conductors or a heat-marked plug out of service immediately. A detachable cordset is replaced whole — never repaired inline, and never taped. “It still works” does not mean the cord is safe.',
    wrongHint: '“It still works” is exactly the reasoning this rule exists to stop.',
  },
  // q_safety_m2m_mains — from mains_wall (commonMistakes + directionality:
  // male-to-male puts live mains on exposed pins).
  {
    unit: 'q_safety_m2m_mains',
    id: 'q_safety_m2m_mains',
    question: 'When is a male-to-male power cable acceptable to build or use?',
    options: [
      'When both ends will be plugged in quickly',
      'When it is clearly labeled as male-to-male',
      'Never — the free end has live, exposed pins',
      'When feeding power from a generator into a building',
    ],
    correctIdx: 2,
    why: {
      0: 'Being quick does not help. The free end is live the instant the other end is plugged in.',
      1: 'A label does not stop the exposed pins from carrying line voltage.',
      3: 'Feeding a building backward this way endangers line workers. It is never the answer.',
    },
    reveal:
      'Energized contacts belong on the recessed (female) side — that is the design rule a male-to-male cable violates. It puts live AC voltage on fully exposed pins, and there is no acceptable use, no labeling fix, and no careful way to do it.',
    wrongHint: 'Picture the free end of the cable the instant the other end goes live.',
  },
  // q_safety_wet — from mains_wall (commonMistakes: wet handling; cautions:
  // GFCI/RCD in damp locations).
  {
    unit: 'q_safety_wet',
    id: 'q_safety_wet',
    question: 'Rain starts reaching a powered outdoor connection point. Handling plugs and receptacles there while anything is energized is:',
    options: [
      'Acceptable if you work quickly and carefully',
      'Not acceptable — de-energize first; water and live power never mix',
      'Acceptable if the connectors feel dry to the touch',
      'Acceptable if you touch only the cable jacket',
    ],
    correctIdx: 1,
    why: {
      0: 'Being quick and careful does not stop current from flowing through the water and through you.',
      2: 'Feeling dry is no proof; water may be inside the connector.',
      3: 'The jacket is not a safety barrier when the connection is wet and live.',
    },
    reveal:
      'Never handle power plugs, receptacles or connections with wet hands, in rain, or in standing water while anything is energized. Outdoors and in damp locations, the circuit itself should be GFCI (RCD) protected — confirmed before powering anything where water is possible.',
    wrongHint: 'The rule has no “if you are careful” clause.',
  },
  // q_safety_mains_mating — from mains_wall (NEMA 5-20 keying: never modify
  // blades) + iec_c13_c14 / iec_c19_c20 (keying protects the wiring) +
  // powercon_xx (directionality: never force, never adapt).
  {
    unit: 'q_safety_mains_mating',
    id: 'q_safety_mains_mating',
    question: 'An AC power connector does not quite fit its receptacle — a hard push or a filed-down blade would “make it work.” What is true?',
    options: [
      'Never force or modify it — the keying protects you; get the right part',
      'Forcing is fine if the voltage matches',
      'Filing a blade down is acceptable on low-power equipment',
      'In an emergency, any AC power connector may be made to mate',
    ],
    correctIdx: 0,
    why: {
      1: 'Keying protects more than voltage: current rating and wiring too.',
      2: 'A modified blade defeats the keying on any equipment.',
      3: 'An emergency is the worst time to make an unsafe connection.',
    },
    reveal:
      'Keying differences are intentional: they prevent a 20 A load from drawing through a 15 A path, and a lighter cordset from feeding a high-current load. Never modify blades or couplers to force a fit — overload and overheating follow. A part that does not fit is telling you it is the wrong part.',
    wrongHint: 'The shapes differ on purpose. What is the keying protecting?',
  },
  // q_safety_unqualified_wiring — from every connectors.power record
  // (safety.cautions: internal wiring/termination/repair is qualified-person
  // work — uniform across mains_wall, IEC couplers, powerCON families).
  {
    unit: 'q_safety_unqualified_wiring',
    id: 'q_safety_unqualified_wiring',
    question: 'The internal wiring, termination or repair of a power plug, cord or receptacle is:',
    options: [
      'Beginner work, if a tutorial is followed closely',
      'Beginner work, as long as the cord is unplugged',
      'Beginner work for low-current couplers only',
      'A qualified person’s job, however simple it looks',
    ],
    correctIdx: 3,
    why: {
      0: 'A tutorial does not make anyone qualified for AC wiring.',
      1: 'The cord is unplugged while you work, but it is live again the moment it is plugged in.',
      2: 'Low current or not, it is still AC wiring.',
    },
    reveal:
      'The same rule holds for every power connector in this lab: identification, inspection and safe use are beginner skills; internal AC wiring, termination and repair belong to qualified people. That does not change because you feel confident, the cord is small, or it would be convenient.',
    wrongHint: 'The boundary is about the work itself, not about how careful the worker plans to be.',
  },
  // q_safety_speakon_mains — from speakon_nl2 / speakon_nl4 (safety cautions +
  // notInterchangeableWith powercon_xx) and powercon_xx / powercon_true1
  // (safety cautions: never a loudspeaker connector).
  {
    unit: 'q_safety_speakon_mains',
    id: 'q_safety_speakon_mains',
    question:
      'A loudspeaker twist-lock connector (speakON-style) and a locking AC power connector look and lock similarly. Which statement is true?',
    options: [
      'They are interchangeable when the current ratings match',
      'They are separate families, and no adapter between them is acceptable',
      'An adapter between them is acceptable for short runs',
      'The twist-lock action means they belong to the same family',
    ],
    correctIdx: 1,
    why: {
      0: 'Matching current ratings does not make two different families interchangeable.',
      2: 'Length does not matter: such an adapter is never acceptable.',
      3: 'A similar locking action does not make them the same family.',
    },
    reveal:
      'The two connectors look alike, but they are not the same. Any adapter between them would put AC voltage on loudspeaker wiring. That means equipment damage and electrical danger. Read the connector markings and the cable label before connecting; never let fit be the test.',
    wrongHint: 'One carries loudspeaker output, the other carries wall power. Can an adapter change what either one is?',
  },
];

/** Lesson takeaway (LessonBanner idiom). */
export const L12_LESSON =
  'You can work out routing, construction, contact roles and troubleshooting from what a connection carries. The critical safety rules are different: follow them every time, with no exceptions. And a connector that fits is never proof that the connection is correct or safe.';
