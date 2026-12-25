/**
 * micSelectData — content for the Microphone Selection Lab (owner spec
 * 2026-08-12). SELECTION and characteristics only: this lab deliberately does
 * NOT reteach transducer physics, polar-pattern creation, proximity-effect
 * physics, placement/stereo technique — those live in the other mic material
 * and appear here only where they affect a selection decision.
 *
 * All example microphones and response curves are FICTIONAL but realistic —
 * no brands, no models, ever. Copy is owner-reviewed lab content; keep the
 * misconception-correcting voice ("higher sensitivity ≠ better").
 */

/** Art kinds drawn by micArt.tsx (visual standards 2026-07-29: recognizable
 *  illustrations, never primitive stand-ins). */
export type MicKind =
  | 'dynamic'
  | 'condenser'
  | 'electret'
  | 'ribbon'
  | 'ldc'
  | 'sdc'
  | 'lav'
  | 'headworn'
  | 'shotgun'
  | 'boundary'
  | 'measurement'
  | 'contact';

// ─────────────────────────────────────────────────────────────────────────────
// Lesson 1 — Meet the Microphone Types

export type MicTypeCard = {
  key: string;
  name: string;
  kind: MicKind;
  /** 'transducer' = operating principle · 'form' = design / form factor. */
  klass: 'transducer' | 'form';
  what: string;
  traits: string[];
  apps: string;
  limitation: string;
};

/** Lesson 1's two groups (beginner waves 2026-11-15, MS-04; owner: "build
 *  waves 1 thru 3"): the photo grid is split by WHAT a name describes, so the
 *  difference shows before any warning is read. The card's class line uses
 *  the same words. */
export const MIC_CLASS_NAMES: Readonly<Record<MicTypeCard['klass'], string>> = {
  transducer: 'HOW IT WORKS INSIDE',
  form: 'SHAPE OR JOB',
};
export const TYPES_TAP_LINE = 'Tap a mic to see what it’s good at, and what it’s not.';
/** Shortened and moved BELOW the grid and card (MS-04): it used to open the
 *  lesson as a dense warning before a single mic card was seen. */
export const CLASS_NOTE =
  'The two groups describe different things, so one microphone can be in both: a shotgun is ' +
  'usually a condenser inside, and a lavalier is usually an electret condenser.';

export const MIC_TYPES: MicTypeCard[] = [
  {
    key: 'dynamic',
    name: 'Moving-Coil Dynamic',
    kind: 'dynamic',
    klass: 'transducer',
    what: 'A passive electromagnetic transducer (it turns sound into an electrical signal): a coil on the diaphragm moves in a magnetic field.',
    traits: [
      'Passive — no power required',
      'Generally rugged',
      'Often relatively low sensitivity',
      'Commonly handles very high sound pressure level (SPL)',
    ],
    apps: 'Live vocals, drums, guitar amplifiers, general reinforcement.',
    limitation: 'Transient and high-frequency detail is generally below a good condenser’s.',
  },
  {
    key: 'condenser',
    name: 'Condenser',
    kind: 'condenser',
    klass: 'transducer',
    what: 'A capacitor capsule: the diaphragm is one of its two plates, and internal electronics turn the changes in capacitance into a signal.',
    traits: [
      'Active — electronics require power',
      'High sensitivity and detail',
      'Excellent transient response',
      'Wide, extended frequency response',
    ],
    apps: 'Studio vocals, acoustic instruments, overheads, orchestral and critical recording.',
    limitation: 'Needs power; generally more delicate than a moving-coil dynamic.',
  },
  {
    key: 'electret',
    name: 'Electret Condenser',
    kind: 'electret',
    klass: 'transducer',
    what: 'A condenser whose capsule carries a permanently charged material — no external polarizing voltage needed.',
    traits: [
      'Tiny to full-size capsules',
      'Low power demands (bias / battery / phantom)',
      'Quality ranges from consumer to excellent',
      'The capsule type inside most pro miniature mics',
    ],
    apps: 'Lavaliers, headsets, older phones, measurement capsules, many studio mics.',
    limitation: 'Quality varies enormously by design — "electret" alone tells you little.',
  },
  {
    key: 'ribbon',
    name: 'Ribbon',
    kind: 'ribbon',
    klass: 'transducer',
    what: 'A thin corrugated metal ribbon suspended in a magnetic field — the ribbon IS the diaphragm.',
    traits: [
      'Usually passive',
      'Natural figure-8 pattern',
      'Smooth, gentle high-frequency rolloff',
      'Low output — needs a quality preamp',
    ],
    apps: 'Guitar amplifiers, brass, drum rooms, smoothing bright sources.',
    limitation: 'Fragile — wind blasts, drops, and phantom power through a miswired cable can damage the ribbon.',
  },
  {
    key: 'ldc',
    name: 'Large-Diaphragm Condenser',
    kind: 'ldc',
    klass: 'form',
    what: 'A condenser built around a large (≈1") capsule, usually side-address and often held in a shock mount.',
    traits: [
      'Typically very low self-noise',
      'Often has a flattering, forward sound',
      'Often multiple selectable patterns',
      'The classic studio mic shape',
    ],
    apps: 'Studio vocals, voiceover, room and instrument recording.',
    limitation: 'Off-axis response is usually less consistent than a small-diaphragm design’s.',
  },
  {
    key: 'sdc',
    name: 'Small-Diaphragm Condenser',
    kind: 'sdc',
    klass: 'form',
    what: 'A condenser with a small capsule in a pencil body, addressed from the end.',
    traits: [
      'Very consistent off-axis response',
      'Precise transient capture',
      'Compact and easy to aim',
      'The most common choice for stereo pairs',
    ],
    apps: 'Acoustic instruments, drum overheads, choir, orchestra, stereo arrays.',
    limitation: 'Self-noise typically runs higher than in a comparable large-diaphragm design.',
  },
  {
    key: 'lav',
    name: 'Lavalier',
    kind: 'lav',
    klass: 'form',
    what: 'A miniature capsule (usually an electret) worn on clothing, usually with a wireless transmitter.',
    traits: [
      'Hands-free and nearly invisible',
      'Constant distance to the talker',
      'Usually omnidirectional',
      'Made to handle sweat and movement',
    ],
    apps: 'Television, theater, corporate presentation, interviews.',
    limitation: 'Clothing can rustle against it, and a voice picked up at the chest sounds less natural.',
  },
  {
    key: 'headworn',
    name: 'Headworn',
    kind: 'headworn',
    klass: 'form',
    what: 'A miniature capsule on an ear-mounted boom that keeps it close to the mouth.',
    traits: [
      'Constant mic-to-mouth distance while moving',
      'High gain-before-feedback (it can be turned up a long way before it howls)',
      'Hands completely free',
      'Sweat-resistant designs available',
    ],
    apps: 'Presenters, theater leads, fitness and dance instruction, worship.',
    limitation: 'Visible on camera; needs per-user fitting and careful hygiene.',
  },
  {
    key: 'shotgun',
    name: 'Shotgun / Interference-Tube',
    kind: 'shotgun',
    klass: 'form',
    what: 'A design made to be very directional: a slotted tube in front of the capsule (usually a condenser) cancels off-axis sound.',
    traits: [
      'Strong forward directivity',
      'Reaches a source from a distance',
      'The film / TV boom standard',
      'Wind protection is widely available',
    ],
    apps: 'Film and video dialogue, location sound, boom operation, sports.',
    limitation: 'Tube directivity weakens at low frequencies, and indoor reflections can color the sound. A shotgun does not zoom in on a source the way a camera lens can.',
  },
  {
    key: 'boundary',
    name: 'Boundary',
    kind: 'boundary',
    klass: 'form',
    what: 'A capsule mounted flush with a large surface, so the reflection from that surface does not arrive late and make the sound hollow (comb filtering).',
    traits: [
      'Invisible in the room',
      'Even pickup across the surface it sits on',
      'No stand in the shot',
      'Hears the half-sphere above the surface',
    ],
    apps: 'Conference tables, stage floors, piano lids, installed rooms.',
    limitation: 'It hears the whole surface and the room, so the surface you choose matters as much as the mic.',
  },
  {
    key: 'measurement',
    name: 'Measurement',
    kind: 'measurement',
    klass: 'form',
    what: 'A small omni condenser capsule (often an electret) engineered for FLAT response and stable calibration — accuracy, not flattery.',
    traits: [
      'Flat, documented response',
      'Omnidirectional by design',
      'Individually calibrated versions exist',
      'Built for analyzers, not consoles',
    ],
    apps: 'Room analysis, system tuning, SPL measurement, real-time analyzer (RTA) work.',
    limitation: 'A flat omni mic is rarely the most musical choice for recording or live sound.',
  },
  {
    key: 'contact',
    name: 'Contact',
    kind: 'contact',
    klass: 'form',
    what: 'A transducer that senses VIBRATION of a surface directly — it does not listen to the air at all.',
    traits: [
      'Extreme isolation from the room',
      'Far less prone to acoustic feedback',
      'Hears only what it touches',
      'Tiny and easy to hide',
    ],
    apps: 'Acoustic instruments on loud stages, experimental sound design.',
    limitation: 'It captures the surface, not the instrument’s sound in air — the tone is different.',
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// Lesson 2 — Characteristics That Matter

export type Characteristic = { key: string; name: string; why: string[]; flag?: string };

/** Lesson 2's opening line (beginner waves 2026-11-15, MS-01; owner: "build
 *  waves 1 thru 3"): it said "tap each one" over sixteen chips at once; it now
 *  says which ones the next modules come back to, so the rest can wait. */
export const CHAR_INTRO =
  '"Dynamic vs. condenser" is nowhere near enough to choose a microphone. The first chips in ' +
  'each group come back in depth in the next modules; skim the rest for now.';

/** The sixteen chips in four small labeled groups (MS-01). Every key of
 *  CHARACTERISTICS appears exactly once (test/labWaves_20261115_F9). */
export const CHAR_GROUPS: readonly { title: string; keys: readonly string[] }[] = [
  { title: 'HOW IT HEARS', keys: ['pattern', 'response', 'offaxis', 'proximity', 'transient'] },
  { title: 'LEVEL AND NOISE', keys: ['sensitivity', 'maxspl', 'selfnoise', 'snr', 'enl'] },
  // Phantom / bias first: Module 6 is about power (checker F9: "the first chips in each group").
  { title: 'POWER AND CABLE', keys: ['power', 'impedance'] },
  { title: 'SIZE AND BUILD', keys: ['size', 'weight', 'rugged', 'environment'] },
];

export const CHARACTERISTICS: Characteristic[] = [
  {
    key: 'pattern',
    name: 'Polar pattern',
    why: [
      'Where the microphone listens — and just as importantly, where it does NOT.',
      'It affects feedback on stage, bleed on a drum kit, and room sound in an untreated space.',
    ],
  },
  {
    key: 'response',
    name: 'Frequency response',
    why: [
      'The microphone’s tonal shape: what it emphasizes, what it attenuates.',
      'Read the curve against the SOURCE and the JOB — a shaped response can be exactly right.',
    ],
    flag: 'Flat does not automatically mean better.',
  },
  {
    key: 'sensitivity',
    name: 'Sensitivity',
    why: [
      'How much electrical output the mic produces for a given acoustic pressure (mV/Pa).',
      'For a quiet source, higher sensitivity can help. For a very loud source, lower sensitivity may be exactly right.',
    ],
    flag: 'Higher sensitivity does not automatically mean a better microphone.',
  },
  {
    key: 'maxspl',
    name: 'Maximum SPL',
    why: [
      'How loud a sound the mic can take before its distortion goes over the limit given in its specs.',
      'A kick drum up close can peak above 140 dB SPL, and a loud guitar cab is not far behind, so check this spec before you choose.',
    ],
  },
  {
    key: 'selfnoise',
    name: 'Self-noise',
    why: [
      'The noise the mic’s own electronics contribute, usually stated in dB(A).',
      'Matters most on QUIET sources — room ambience, soft strings — where it sits right under the signal.',
    ],
  },
  {
    key: 'snr',
    name: 'Signal-to-noise ratio',
    why: [
      'Self-noise restated as one usable number: how far a 94 dB SPL reference signal sits above the mic’s own noise.',
    ],
  },
  {
    key: 'enl',
    name: 'Equivalent noise level',
    why: [
      'Self-noise expressed as a sound level. A rating of 14 dB means the mic’s own hiss is as strong as a real 14 dB SPL sound would be.',
    ],
  },
  {
    key: 'impedance',
    name: 'Output impedance',
    why: [
      'How the mic drives long cables and interacts with the preamp input. Low output impedance into a much higher preamp impedance is the professional norm.',
    ],
  },
  {
    key: 'power',
    name: 'Phantom / bias requirements',
    why: [
      'What the rig must supply. If the location’s recorder or console can’t power it, the "better" mic is the wrong mic.',
    ],
  },
  {
    key: 'transient',
    name: 'Transient behavior',
    why: [
      'How faithfully the mic tracks fast attacks — snare cracks, plucked strings, percussion detail.',
    ],
  },
  {
    key: 'offaxis',
    name: 'Off-axis response',
    why: [
      'What the mic sounds like from the sides and rear. Bleed mostly arrives off-axis — the QUESTION is whether it arrives colored or natural.',
    ],
  },
  {
    key: 'proximity',
    name: 'Proximity effect',
    why: [
      'Directional mics boost bass as the source gets close. Depending on the job, that is a help (vocal warmth on stage) or a problem (boomy lectern speech).',
    ],
  },
  {
    key: 'size',
    name: 'Physical size',
    why: [
      'Determines where the mic can physically GO — inside a kick drum port, just above a film frame line (the top edge of the shot), on a collar.',
    ],
  },
  {
    key: 'weight',
    name: 'Weight',
    why: [
      'A boom operator may hold the mic overhead for hours, so every gram counts.',
    ],
  },
  {
    key: 'rugged',
    name: 'Ruggedness',
    why: [
      'Will it survive a drop, a hit from a drumstick, or a ride in the van? Road mics are chosen for this above almost everything.',
    ],
  },
  {
    key: 'environment',
    name: 'Environmental suitability',
    why: [
      'Can the mic take wind, rain, humidity, temperature swings, sweat, and salt air? Outdoors is much harder on a mic than a control room is.',
    ],
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// Lesson 3 — Polar Pattern Selection

export type PatternKey = 'omni' | 'cardioid' | 'super' | 'hyper' | 'fig8';

export const PATTERNS: { key: PatternKey; name: string; blurb: string }[] = [
  { key: 'omni', name: 'Omni', blurb: 'Equal pickup in all directions.' },
  { key: 'cardioid', name: 'Cardioid', blurb: 'Front pickup, rear rejection.' },
  { key: 'super', name: 'Supercardioid', blurb: 'Tighter front, small rear lobe.' },
  { key: 'hyper', name: 'Hypercardioid', blurb: 'Tighter still, larger rear lobe.' },
  { key: 'fig8', name: 'Figure-8', blurb: 'Front AND back; maximum side rejection.' },
];

/** Normalized pattern magnitude at angle θ (radians, 0 = on-axis front). */
export function polarR(p: PatternKey, theta: number): number {
  const c = Math.cos(theta);
  switch (p) {
    case 'omni':
      return 1;
    case 'cardioid':
      return Math.abs(0.5 + 0.5 * c);
    case 'super':
      return Math.abs(0.366 + 0.634 * c);
    case 'hyper':
      return Math.abs(0.25 + 0.75 * c);
    case 'fig8':
      return Math.abs(c);
  }
}

/** Stage neighbours around the mic. angleDeg: 0 = front (up), clockwise. */
export type StageSource = { key: string; label: string; angleDeg: number; dist: number; wanted?: boolean };

export const STAGE_SOURCES: StageSource[] = [
  // A stage vocal mic aimed at the singer (art fix 2026-10-16): the audience
  // is DOWNSTAGE, behind the mic (it was at 38°, beside the singer, which no
  // stage layout explains), the wedge straight behind the mic.
  { key: 'source', label: 'Singer · wanted', angleDeg: 0, dist: 0.72, wanted: true },
  { key: 'audience', label: 'Audience', angleDeg: 140, dist: 0.95 },
  { key: 'drums', label: 'Drum kit', angleDeg: 96, dist: 0.8 },
  { key: 'monitor', label: 'Wedge monitor', angleDeg: 180, dist: 0.62 },
  { key: 'wall', label: 'Reflective wall', angleDeg: 232, dist: 0.98 },
  { key: 'hvac', label: 'HVAC vent', angleDeg: 292, dist: 0.9 },
];

export const PATTERN_REASONS: { key: string; text: string; goodFor: PatternKey[] }[] = [
  { key: 'rear', text: 'Reject sound arriving from behind the microphone', goodFor: ['cardioid'] },
  { key: 'near', text: 'Reduce a nearby unwanted source with a tighter front pickup', goodFor: ['super', 'hyper'] },
  { key: 'equal', text: 'Pick up sound equally from all directions', goodFor: ['omni'] },
  { key: 'frontback', text: 'Pick up sound from the front AND the back at once', goodFor: ['fig8'] },
  { key: 'side', text: 'Reject as much sound as possible from the sides', goodFor: ['fig8'] },
];

export const PATTERN_LESSON =
  'A polar pattern is a DECISION tool: you are choosing what to reject as much as what to pick up. ' +
  'The Microphone Principles lab shows how patterns are created. Here, only the choice matters.';

// ─────────────────────────────────────────────────────────────────────────────
// Lesson 4 — Frequency Response & Tonal Character

export type CurveCard = {
  key: string;
  name: string;
  /** Normalized points [x 0..1 (log 20 Hz→20 kHz), y dB −14..+8]. */
  pts: [number, number][];
  emphasize: string;
  attenuate: string;
  useful: string;
};

export const CURVES: CurveCard[] = [
  {
    key: 'a',
    name: 'A · Relatively flat',
    pts: [
      [0, -1.5],
      [0.08, -0.4],
      [0.2, 0],
      [0.5, 0],
      [0.8, 0.3],
      [0.92, -0.3],
      [1, -1.8],
    ],
    emphasize: 'Nothing in particular — it reports the source as it is.',
    attenuate: 'Only the extreme ends, gently.',
    useful: 'Critical recording, work that needs near-measurement accuracy, and sources whose tone is already right.',
  },
  {
    key: 'b',
    name: 'B · Presence rise (3–6 kHz)',
    pts: [
      [0, -1],
      [0.2, 0],
      [0.55, 0.2],
      [0.72, 2.2],
      [0.8, 4.2],
      [0.87, 2.4],
      [0.94, 0.4],
      [1, -1.2],
    ],
    emphasize: 'Speech intelligibility and vocal "cut" in the presence band.',
    attenuate: 'Nothing much. The rise is what shapes the sound.',
    useful: 'Vocals that must ride over a band, broadcast speech, live reinforcement.',
  },
  {
    key: 'c',
    name: 'C · Low-frequency rolloff',
    pts: [
      [0, -12],
      [0.1, -8],
      [0.2, -3.5],
      [0.3, -1],
      [0.42, 0],
      [0.7, 0.2],
      [0.9, 0],
      [1, -1],
    ],
    emphasize: 'The midrange, by getting the low end out of the way.',
    attenuate: 'Rumble, handling noise, stage wash, HVAC — mostly the lows below about 100–150 Hz. The lower the frequency, the deeper the cut.',
    useful: 'Lecterns and stages with structure-borne noise; sources with no useful lows.',
  },
  {
    key: 'd',
    name: 'D · Extended high-frequency response',
    pts: [
      [0, -2],
      [0.2, 0],
      [0.55, 0],
      [0.78, 0.8],
      [0.9, 2.6],
      [1, 3.2],
    ],
    emphasize: '"Air" — harmonic detail at the very top of the spectrum.',
    attenuate: 'Nothing; the point is what it keeps.',
    useful: 'Overheads, acoustic instruments, orchestral work where sheen matters.',
  },
  {
    key: 'e',
    name: 'E · Strongly shaped (voiced for one job)',
    pts: [
      [0, 1],
      [0.12, 5],
      [0.22, 3],
      [0.38, -4],
      [0.5, -7.5],
      [0.62, -4],
      [0.76, 4.5],
      [0.86, 5.5],
      [0.95, 1],
      [1, -2],
    ],
    emphasize: 'Low-end punch AND attack click at once.',
    attenuate: 'The boxy low-mids between them, aggressively.',
    useful: 'Close on a kick drum: the EQ is already built into the microphone.',
  },
];

export const CURVE_LESSON =
  'Flat does not automatically mean better. A deliberately shaped response may be exactly what an ' +
  'application requires. When you choose the microphone, you choose its curve too.';

// ─────────────────────────────────────────────────────────────────────────────
// Lesson 5 — Sensitivity, Noise & SPL

export type SourceTier = { key: string; label: string; examples: string };

export const SOURCE_TIERS: SourceTier[] = [
  { key: 'vquiet', label: 'Very quiet', examples: 'Room ambience · soft acoustic instrument' },
  { key: 'quiet', label: 'Quiet', examples: 'Speech · acoustic guitar' },
  { key: 'mid', label: 'Moderate', examples: 'Strong vocal · acoustic piano' },
  { key: 'loud', label: 'Loud', examples: 'Snare drum · guitar cabinet · brass' },
  { key: 'vloud', label: 'Extremely loud', examples: 'Kick drum, close' },
];

export type MicProfile = { key: string; name: string; kind: MicKind; traits: string };

export const MIC_PROFILES: MicProfile[] = [
  { key: 'cond', name: 'Studio condenser', kind: 'ldc', traits: 'High sensitivity · very low self-noise · moderate max SPL' },
  { key: 'dyn', name: 'Moving-coil dynamic', kind: 'dynamic', traits: 'Low sensitivity · passive · very high max SPL' },
  { key: 'lav', name: 'Electret lavalier', kind: 'lav', traits: 'Medium sensitivity · moderate self-noise · medium max SPL' },
];

export type MatchVerdict = 'good' | 'caution' | 'watch';

/** verdicts[tier][profile] — honest, spec-driven matches with the reason. */
export const SPL_MATCH: Record<string, Record<string, { v: MatchVerdict; note: string }>> = {
  vquiet: {
    cond: { v: 'good', note: 'High sensitivity + very low self-noise: built for exactly this.' },
    dyn: { v: 'caution', note: 'It works, but with low sensitivity a quiet source needs a lot of clean preamp gain. The noise you hear will come from the gear after the mic.' },
    lav: { v: 'caution', note: 'Its self-noise sits close under a source this quiet — audible hiss is likely.' },
  },
  quiet: {
    cond: { v: 'good', note: 'Comfortable: plenty of output, noise floor far below the source.' },
    dyn: { v: 'watch', note: 'Usable with a good preamp; detail and noise depend on the gear after the mic.' },
    lav: { v: 'good', note: 'Speech is what a lavalier is designed around.' },
  },
  mid: {
    cond: { v: 'good', note: 'Well within range — output is strong, noise is irrelevant here.' },
    dyn: { v: 'good', note: 'A good match: the source is loud enough that low sensitivity is not a problem.' },
    lav: { v: 'good', note: 'Fine — placement, not electronics, is the challenge now.' },
  },
  loud: {
    cond: { v: 'watch', note: 'Check the max SPL spec, and use the pad (a level-cut switch) if the mic has one. Many condensers can handle this level.' },
    dyn: { v: 'good', note: 'Classic use: very high SPL capability and low sensitivity are exactly right.' },
    lav: { v: 'caution', note: 'Close to its limits: many lavalier capsules distort below this level, so check the max SPL spec.' },
  },
  vloud: {
    cond: { v: 'caution', note: 'Only with a documented very high max SPL rating, and with the pad on if it has one.' },
    dyn: { v: 'good', note: 'This is why these mics live inside kick drums.' },
    lav: { v: 'caution', note: 'Wrong tool — expect distortion well before the source peaks.' },
  },
};

export const SPL_LESSON =
  'Three specs answer one question: can THIS microphone capture THIS source cleanly? Sensitivity sets how much ' +
  'output you get, self-noise sets the floor under quiet sources, and maximum SPL sets the ceiling over loud ones.';

// ─────────────────────────────────────────────────────────────────────────────
// Lesson 6 — Active vs Passive / Power

export type PowerCase = { key: string; name: string; kind: MicKind; powered: boolean; lines: string[] };

export const POWER_CASES: PowerCase[] = [
  {
    key: 'dyn',
    name: 'Passive moving-coil',
    kind: 'dynamic',
    powered: false,
    lines: ['No power needed.', 'Plug in anywhere with a mic input.'],
  },
  {
    key: 'ribbon',
    name: 'Passive ribbon',
    kind: 'ribbon',
    powered: false,
    lines: [
      'The ribbon itself needs no power.',
      '(Active ribbon designs with built-in electronics exist — those DO need power.)',
      'Leave phantom power off while you plug in or patch cables. Check the mic’s manual before you turn phantom power on: it can harm some ribbons, but active ribbons need it.',
    ],
  },
  {
    key: 'cond',
    name: 'Condenser',
    kind: 'ldc',
    powered: true,
    lines: ['The electronics require power.', 'In professional rigs that is most commonly 48 V phantom power on the mic cable.'],
  },
];

export const POWER_NUANCE =
  '"Condenser" does not necessarily mean "48 V only." Some run on batteries, lower-voltage phantom ' +
  'schemes, plug-in power from a camera or recorder, or the maker’s own power supply. For professional audio, ' +
  'however, 48 V phantom is extremely common — the selection question is simply: can the rig on THIS job power THIS mic? ' +
  'Most tube (valve) condensers are the clear exception: they do not run on phantom but on their own power supply, joined to the mic ' +
  'by a dedicated multi-pin cable, and the audio goes from the supply on to the mic input.';

// ─────────────────────────────────────────────────────────────────────────────
// Lesson 7 — Form Factor Matters

export type FormFactor = { key: string; name: string; kind: MicKind; apps: string[] };

export const FORM_FACTORS: FormFactor[] = [
  { key: 'handheld', name: 'Handheld', kind: 'dynamic', apps: ['Vocal performance', 'Interviews', 'Presentations'] },
  { key: 'lav', name: 'Lavalier', kind: 'lav', apps: ['Television', 'Theater', 'Corporate presentation'] },
  { key: 'headworn', name: 'Headworn', kind: 'headworn', apps: ['Presenters', 'Theater', 'Fitness / instruction'] },
  { key: 'shotgun', name: 'Shotgun', kind: 'shotgun', apps: ['Film / video', 'Location dialogue', 'Boom operation'] },
  { key: 'boundary', name: 'Boundary', kind: 'boundary', apps: ['Conference table', 'Stage / floor', 'Installed rooms'] },
  { key: 'sdc', name: 'Pencil / SDC (small-diaphragm condenser)', kind: 'sdc', apps: ['Instrument recording', 'Stereo arrays', 'Choir / orchestra'] },
  { key: 'ldc', name: 'Large-diaphragm studio', kind: 'ldc', apps: ['Vocals', 'Voiceover', 'Instruments'] },
];

export const FORM_LESSON =
  'The same capsule technology in a different body is a different tool. ' +
  'The physical design of a microphone can be as important as its specifications.';

// ─────────────────────────────────────────────────────────────────────────────
// Lesson 8 — Selecting for the Environment

/** `chip`: the chip's own words, a letter AND a place (beginner waves
 *  2026-11-15, MS-03; owner: "build waves 1 thru 3"): the chips read only
 *  A, B and C, so nothing said which world each one opened. */
export type EnvScenario = { key: string; title: string; chip: string; sub: string; priorities: string[] };

export const ENV_SCENARIOS: EnvScenario[] = [
  {
    key: 'studio',
    title: 'A · Controlled recording studio',
    chip: 'A · Studio',
    sub: 'The room is quiet, treated, and yours.',
    priorities: ['Tonal detail', 'Low self-noise', 'The desired frequency response', 'Freedom to choose, since the acoustics are controlled'],
  },
  {
    key: 'stage',
    title: 'B · Loud concert stage',
    chip: 'B · Loud stage',
    sub: 'Monitors, backline, and a PA all fighting the vocal.',
    priorities: ['Feedback rejection (from the polar pattern)', 'Well-behaved off-axis response', 'Ruggedness', 'Low handling noise', 'Bleed control'],
  },
  {
    key: 'outdoor',
    title: 'C · Outdoor interview',
    chip: 'C · Outdoors',
    sub: 'Weather, traffic, and no room acoustics.',
    priorities: ['Wind protection', 'Low handling noise', 'Isolation from surroundings', 'Physical placement options', 'Environmental protection'],
  },
];

export const ENV_LESSON =
  'The same voice gives you three very different problems to solve. ' +
  'The environment changes your priorities before you open a single spec sheet.';

// ─────────────────────────────────────────────────────────────────────────────
// Lesson 9 — Application Explorer

export type JobEntry = {
  key: string;
  name: string;
  /** [characteristic, stars 1..5] */
  ratings: [string, number][];
  note: string;
};

export type JobGroup = { key: string; name: string; jobs: JobEntry[] };

/**
 * Lesson 9's answer (fix round 2026-11-14, F9 item 6: the card ended on
 * "WHICH MICROPHONE CHARACTERISTICS SATISFY THESE REQUIREMENTS?" with nothing
 * after it). Each requirement a job card rates → the characteristic that
 * meets it, and the lesson of this lab that shows it. Suggestions, never a
 * named mic: "No 'correct microphone' is listed on purpose".
 */
export const JOB_FIT: Readonly<Record<string, string>> = {
  'Feedback rejection': 'a directional pattern with its quiet side toward the speakers (Module 3)',
  'Gain-before-feedback': 'a mic that stays very close to the mouth, so the voice needs less gain (Module 1)',
  'Room rejection': 'a directional pattern, worked close (Module 3)',
  Isolation: 'a directional pattern aimed away from nearby instruments (Module 3)',
  Directivity: 'a tight pattern, or the even tighter pickup of an interference tube (Modules 1 and 3)',
  'Out-of-frame reach': 'a tight pattern that still picks up speech from above the frame line (Modules 1 and 3)',
  'Off-axis consistency': 'a pattern whose sides sound like its front, often a small diaphragm (Modules 1 and 2)',
  'Proximity behavior': 'a directional mic’s bass lift up close: useful, or kept in check (Module 2)',
  Ruggedness: 'a tough body, the moving-coil dynamic’s strength (Modules 1 and 2)',
  'Handling noise': 'a body that isolates its capsule from hands and stands, or a low-frequency rolloff below the voice (Modules 1 and 4)',
  'Tonal detail': 'a response and transient behavior that keep the detail (Modules 2 and 4)',
  'Transient detail': 'fast transient behavior, a condenser’s strength (Modules 1 and 2)',
  'Desired voicing': 'a frequency response shaped for this voice (Module 4)',
  'Midrange voicing': 'a frequency response with the midrange this source needs (Module 4)',
  'Speech intelligibility': 'a presence rise where speech is understood (Module 4)',
  'Extended highs': 'a response that reaches high, often a condenser (Modules 1 and 4)',
  'Smooth highs': 'a gentle top end, a classic strength of ribbons (Module 1)',
  'Low-frequency response': 'a response that reaches low (Module 4)',
  'Low-frequency rolloff': 'a response that rolls off the rumble (Module 4)',
  'Self-noise': 'low self-noise, so hiss does not cover a quiet source (Module 5)',
  'Max SPL': 'a high maximum SPL, so the mic does not distort on a loud source (Module 5)',
  Consistency: 'the same response every day: a dependable body and voicing (Modules 2 and 4)',
  'Ease of use': 'no extra power or setup to get wrong (Module 6)',
  'Compact mounting': 'a small body or a clip-on form (Module 7)',
  'Discreet size': 'a slim, small body (Module 7)',
  Invisibility: 'a lavalier, headworn, or boundary form (Module 7)',
  Weight: 'a light body: it is held for hours (Modules 2 and 7)',
  'Sweat/wear tolerance': 'a body made to take sweat and daily wear (Modules 2 and 8)',
  'Wind tolerance': 'a body and windscreen made for outdoors (Modules 2 and 8)',
  'Wind protection': 'a windscreen or windjammer (furry windscreen) over the capsule (Modules 1 and 8)',
  'Stereo pairing': 'a matched pair, often small-diaphragm (Module 1)',
  'Stereo imaging': 'a matched pair (Module 1)',
  'Even coverage': 'a wide pattern, or a boundary mic on the table (Modules 1 and 3)',
  'Speech clarity': 'a presence rise where speech is understood (Module 4)',
  'Bleed control': 'a directional pattern, worked close (Module 3)',
  'Flat response': 'a curve with no strong boosts or cuts (Module 4)',
  Calibration: 'a measurement mic that was calibrated individually (Module 1)',
  'Omni pattern': 'equal pickup in all directions (Module 3)',
  Voicing: 'a shaped frequency response (Module 4)',
  'Extended response': 'a response that reaches both low and high (Module 4)',
  'Environmental toughness': 'a body made for weather, damp and cold (Modules 2 and 8)',
  'Power flexibility': 'a mic that runs on little or no power (Module 6)',
};

export const JOB_GROUPS: JobGroup[] = [
  {
    key: 'voice',
    name: 'Voice',
    jobs: [
      { key: 'livevocal', name: 'Live vocal', ratings: [['Feedback rejection', 5], ['Ruggedness', 5], ['Handling noise', 4], ['Tonal detail', 3]], note: 'A tight pattern, a body that survives the road, and a presence rise that helps the voice cut through.' },
      { key: 'studiovocal', name: 'Studio vocal', ratings: [['Tonal detail', 5], ['Self-noise', 5], ['Desired voicing', 4], ['Max SPL', 2]], note: 'Low noise and the RIGHT response for this singer — pattern matters less in a treated room.' },
      { key: 'voiceover', name: 'Voiceover', ratings: [['Self-noise', 5], ['Tonal detail', 5], ['Proximity behavior', 3], ['Ruggedness', 1]], note: 'The mic sits inches from a quiet, controlled voice, so a low noise floor matters most.' },
      { key: 'podcast', name: 'Podcast', ratings: [['Room rejection', 4], ['Ease of use', 4], ['Tonal detail', 3], ['Self-noise', 3]], note: 'Untreated rooms favor directional mics worked close.' },
      { key: 'interview', name: 'Interview', ratings: [['Ruggedness', 4], ['Handling noise', 4], ['Wind tolerance', 4], ['Tonal detail', 3]], note: 'Field work calls for a mic that can take handling, weather, and a rushed setup.' },
      { key: 'lectern', name: 'Lectern', ratings: [['Feedback rejection', 5], ['Low-frequency rolloff', 4], ['Discreet size', 4], ['Tonal detail', 2]], note: 'A slim directional capsule with the rumble rolled off right at the mic.' },
      { key: 'theater', name: 'Theater', ratings: [['Invisibility', 5], ['Gain-before-feedback', 5], ['Sweat/wear tolerance', 4], ['Tonal detail', 3]], note: 'Headworn or hidden lavalier — most shows keep it out of sight.' },
      { key: 'broadcast', name: 'Broadcast', ratings: [['Speech intelligibility', 5], ['Consistency', 5], ['Self-noise', 4], ['Max SPL', 2]], note: 'A speech-friendly response that stays the same, hour after hour.' },
    ],
  },
  {
    key: 'instruments',
    name: 'Instruments',
    jobs: [
      { key: 'kick', name: 'Kick', ratings: [['Max SPL', 5], ['Low-frequency response', 5], ['Ruggedness', 4], ['Self-noise', 1]], note: 'The mic must handle extreme SPL, and its voicing (or EQ) should bring out punch and click.' },
      { key: 'snare', name: 'Snare', ratings: [['Max SPL', 5], ['Ruggedness', 5], ['Isolation', 4], ['Self-noise', 1]], note: 'A stick WILL hit the mic eventually. Plan for that.' },
      { key: 'toms', name: 'Toms', ratings: [['Max SPL', 5], ['Compact mounting', 4], ['Isolation', 4], ['Self-noise', 1]], note: 'Clip-on dynamic mics are made for tight spaces like this.' },
      { key: 'overheads', name: 'Cymbals / overheads', ratings: [['Transient detail', 5], ['Extended highs', 4], ['Off-axis consistency', 4], ['Max SPL', 3]], note: 'Much of the kit reaches these mics from off-axis, so off-axis sound must be natural too.' },
      { key: 'gtramp', name: 'Guitar amplifier', ratings: [['Max SPL', 5], ['Ruggedness', 4], ['Midrange voicing', 4], ['Self-noise', 1]], note: 'Loud, close, and full of midrange: dynamics and ribbons are common choices.' },
      { key: 'acgtr', name: 'Acoustic guitar', ratings: [['Transient detail', 5], ['Self-noise', 4], ['Off-axis consistency', 4], ['Max SPL', 2]], note: 'A small-diaphragm condenser suits this quiet, detailed source.' },
      { key: 'piano', name: 'Piano', ratings: [['Off-axis consistency', 5], ['Transient detail', 4], ['Self-noise', 4], ['Stereo pairing', 4]], note: 'A huge source, so a matched pair and an even off-axis response help.' },
      { key: 'strings', name: 'Strings', ratings: [['Self-noise', 5], ['Smooth highs', 4], ['Tonal detail', 4], ['Max SPL', 1]], note: 'Quiet and delicate; harshness shows instantly.' },
      { key: 'brass', name: 'Brass', ratings: [['Max SPL', 4], ['Smooth highs', 4], ['Tonal detail', 3], ['Ruggedness', 3]], note: 'Loud AND bright — ribbons’ gentle top is a classic answer.' },
      { key: 'woodwinds', name: 'Woodwinds', ratings: [['Self-noise', 4], ['Tonal detail', 4], ['Off-axis consistency', 4], ['Max SPL', 2]], note: 'The sound comes from the whole instrument, not just the bell — even pickup matters.' },
      { key: 'perc', name: 'Percussion', ratings: [['Transient detail', 5], ['Max SPL', 4], ['Ruggedness', 3], ['Self-noise', 2]], note: 'A clear attack matters most, and some percussion instruments are shockingly loud.' },
    ],
  },
  {
    key: 'production',
    name: 'Production / AV',
    jobs: [
      { key: 'film', name: 'Film dialogue', ratings: [['Directivity', 5], ['Out-of-frame reach', 5], ['Wind protection', 4], ['Weight', 4]], note: 'Directional reach from above the frame line is exactly what a shotgun is made for.' },
      { key: 'boom', name: 'Boom', ratings: [['Weight', 5], ['Directivity', 5], ['Handling noise', 4], ['Ruggedness', 3]], note: 'Someone holds this mic overhead for hours, so every gram counts.' },
      { key: 'conference', name: 'Conference room', ratings: [['Invisibility', 4], ['Even coverage', 4], ['Speech clarity', 4], ['Tonal detail', 2]], note: 'Boundary mics disappear into the table and hear everyone.' },
      { key: 'how', name: 'House of worship', ratings: [['Feedback rejection', 5], ['Invisibility', 4], ['Consistency', 4], ['Tonal detail', 3]], note: 'This job has the needs of a live stage and of a broadcast at the same time.' },
      { key: 'stage', name: 'Stage', ratings: [['Feedback rejection', 5], ['Ruggedness', 5], ['Bleed control', 4], ['Tonal detail', 3]], note: 'This is live sound, so pattern and toughness matter more than fine detail.' },
      { key: 'measure', name: 'Measurement', ratings: [['Flat response', 5], ['Calibration', 5], ['Omni pattern', 5], ['Voicing', 1]], note: 'Accuracy is the whole job, so a mic that flatters the sound is the wrong choice.' },
      { key: 'ambience', name: 'Ambience', ratings: [['Self-noise', 5], ['Stereo imaging', 4], ['Extended response', 4], ['Max SPL', 1]], note: 'The room IS the source, so the mic’s own noise must be quieter than the room.' },
      { key: 'field', name: 'Field recording', ratings: [['Self-noise', 5], ['Wind protection', 5], ['Environmental toughness', 4], ['Power flexibility', 3]], note: 'Nature is quiet and the weather can be rough. Far from an outlet, mics that draw little power save the recorder’s battery.' },
    ],
  },
];

export const JOBS_LESSON =
  'No "correct microphone" is named here, and that is on purpose. The job sets your PRIORITIES. The priorities tell you which ' +
  'CHARACTERISTICS you need. Those characteristics, not habit or brand names, lead you to the microphone.';

// ─────────────────────────────────────────────────────────────────────────────
// Final Challenge — Choose the Microphone

export type ChallengeMic = { key: string; label: string; kind: MicKind; specs: string[] };

export const CHALLENGE_MICS: ChallengeMic[] = [
  { key: 'A', label: 'Microphone A', kind: 'ldc', specs: ['Large-diaphragm condenser', 'Cardioid', 'High sensitivity', 'Very low self-noise'] },
  { key: 'B', label: 'Microphone B', kind: 'shotgun', specs: ['Shotgun condenser', 'Highly directional', 'Wind protection available', 'Boom-ready'] },
  { key: 'C', label: 'Microphone C', kind: 'measurement', specs: ['Omni measurement mic', 'Flat response', 'Calibrated', 'No wind accessories'] },
  { key: 'D', label: 'Microphone D', kind: 'dynamic', specs: ['Handheld moving-coil', 'Cardioid', 'Rugged', 'Low handling noise'] },
  { key: 'E', label: 'Microphone E', kind: 'lav', specs: ['Wireless lavalier (electret)', 'Omni miniature capsule', 'Body-worn', 'Windjammer (furry windscreen) available'] },
];

export const CHALLENGE_BASE = {
  title: 'Outdoor interview',
  conditions: ['One speaker', 'Moderate traffic noise', 'Wind', 'Camera must stay several feet away', 'Boom operator available'],
  correct: 'B',
  accept: ['E'] as string[],
  explain:
    'With a boom operator and a distant camera, the highly directional shotgun can reach the speaker, reject the traffic, ' +
    'and take proper wind protection. A wireless lavalier with a windscreen is also a fair choice, and many crews run both. ' +
    'The large-diaphragm condenser is too sensitive to wind and handling; the measurement omni hears the whole street; the handheld works, but it puts a mic in the shot that the boom makes unnecessary.',
};

export const CHALLENGE_FACTORS: { key: string; label: string; correct: boolean }[] = [
  { key: 'directivity', label: 'Directionality', correct: true },
  { key: 'distance', label: 'Working distance / application', correct: true },
  { key: 'wind', label: 'Wind protection', correct: true },
  { key: 'maxspl', label: 'Maximum SPL', correct: false },
  { key: 'vintage', label: 'Vintage appearance', correct: false },
  { key: 'impedance', label: 'Lowest impedance', correct: false },
];

export type ChallengeVariant = { key: string; prompt: string; correct: string; accept: string[]; explain: string };

export const CHALLENGE_VARIANTS: ChallengeVariant[] = [
  {
    key: 'noboom',
    prompt: 'The boom operator is no longer available. Choose again.',
    correct: 'D',
    accept: ['E'],
    explain:
      'Without a boom, the mic must stay close to the speaker. The rugged handheld in the interviewer’s hand is the classic ' +
      'field answer. Its cardioid capsule, close to the mouth, rejects the traffic and copes with the wind; the price is a mic in the shot. ' +
      'The wireless lavalier is also defensible. It is hidden and hands-free, but its omni capsule hears more of the street, it is slower to rig, and clothing noise rises in wind.',
  },
  {
    key: 'studio',
    prompt: 'The interview is now inside a quiet studio. Choose again.',
    correct: 'A',
    accept: [],
    explain:
      'Wind and traffic are gone, and the priorities flip to tonal detail and low noise — exactly what the ' +
      'large-diaphragm condenser was built for. The shotgun’s tube can sound colored indoors.',
  },
  {
    key: 'walking',
    prompt: 'The interviewee must walk around freely. Choose again.',
    correct: 'E',
    accept: [],
    explain:
      'When the speaker moves, it is hard to keep a boom or a handheld on them. The wireless lavalier travels WITH the speaker at a ' +
      'constant distance, with a windjammer for outside.',
  },
];

export const CHALLENGE_LESSON =
  'No microphone is best for every job. The right one fits the source, ' +
  'the environment, the placement, the production requirements, and the desired result.';

// ─────────────────────────────────────────────────────────────────────────────
// Optional — Build Your Mic Locker

export type LockerMic = { key: string; name: string; kind: MicKind; covers: string[] };

export const LOCKER_JOBS: { key: string; name: string }[] = [
  { key: 'vocrec', name: 'Vocal recording' },
  { key: 'livevoc', name: 'Live vocal' },
  { key: 'kick', name: 'Kick drum' },
  { key: 'snare', name: 'Snare' },
  { key: 'acgtr', name: 'Acoustic guitar' },
  { key: 'gtrcab', name: 'Guitar cabinet' },
  { key: 'piano', name: 'Piano' },
  { key: 'interview', name: 'Interview' },
  { key: 'choir', name: 'Choir' },
  { key: 'field', name: 'Field recording' },
];

export const LOCKER_MICS: LockerMic[] = [
  { key: 'ldc', name: 'Large-diaphragm condenser', kind: 'ldc', covers: ['vocrec', 'piano', 'acgtr'] },
  { key: 'handheld', name: 'Handheld dynamic', kind: 'dynamic', covers: ['livevoc', 'interview', 'gtrcab'] },
  { key: 'instdyn', name: 'Instrument dynamic', kind: 'dynamic', covers: ['snare', 'gtrcab'] },
  { key: 'kickdyn', name: 'Large-diaphragm dynamic (kick)', kind: 'dynamic', covers: ['kick', 'gtrcab'] },
  { key: 'sdcpair', name: 'Small-diaphragm condenser pair', kind: 'sdc', covers: ['acgtr', 'piano', 'choir', 'field'] },
  { key: 'shotgun', name: 'Shotgun + wind kit', kind: 'shotgun', covers: ['interview', 'field'] },
  { key: 'lav', name: 'Wireless lavalier', kind: 'lav', covers: ['interview'] },
  { key: 'ribbon', name: 'Ribbon', kind: 'ribbon', covers: ['gtrcab'] },
  { key: 'boundary', name: 'Boundary', kind: 'boundary', covers: ['piano'] },
  { key: 'ldc2', name: 'Second large-diaphragm condenser', kind: 'ldc', covers: ['vocrec'] },
];

export const LOCKER_SLOTS = 6;

export const LOCKER_LESSON =
  'Versatility is a characteristic too. A second large-diaphragm condenser may cover nothing new, while ' +
  'a small-diaphragm pair may cover several missing jobs. Think about the whole locker, not one mic at a time.';
