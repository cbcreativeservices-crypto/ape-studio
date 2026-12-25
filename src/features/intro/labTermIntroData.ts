/**
 * labTermIntroData — which glossary term opens each lab (owner 2026-10-19).
 *
 * GENERATED from the live glossary on 2026-10-19 (read-only query of
 * `glossary.plain_english`, rows visible in the app = rows with a topic).
 * Every `plainEnglish` below is the glossary text VERBATIM, never a
 * paraphrase, EXCEPT four lab-worded cards the owner approved on 2026-11-15
 * ("build waves 1 thru 3", D62: EqLab, CompressionLab, GateLab, LimiterLab;
 * do not re-copy the glossary over them). `glossaryId` names the row each came
 * from (it also keys the card's seen flag), so a later glossary edit can be
 * re-copied into the verbatim ones. Keyed by labTermKey() (labTermIntros.ts).
 *
 *   'wired' — the popup shows (members only, once per glossary TERM per
 *             device: labs that share a term share one seen flag).
 *   'hold'  — no usable glossary row yet: NO popup until one exists (none
 *             today). To wire one: change it to a wired row with the chosen
 *             term, its exact plain-English text and its glossary id.
 *   'none'  — no popup, by the owner's decision (the Audio Calculator
 *             Laboratory). Not pending.
 *
 * THE RULE (owner 2026-10-19): each popup explains the lab's ACTION, or its
 * device, as it applies to audio ("always explain the action"; "miking is the
 * action, that is what is defined"). Never a row with the wrong meaning (the
 * air-pressure "Compression", the synth "Voice", the RF "Spectrum Analyzer",
 * the operations "Monitoring") and never a row whose text names a maker,
 * model or product ("FM Synthesis", "Microphone types", "Auto-Tune", and
 * "Pitch Correction", whose text ends with the product's name). Rows re-read
 * and md5-checked against the live glossary 2026-10-19.
 */
export type LabTermEntry =
  | { status: 'wired'; lab: string; term: string; plainEnglish: string; glossaryId: string }
  | { status: 'hold'; lab: string; candidates: readonly string[]; suggested: string | null }
  /** No popup for this lab, by the owner's decision (not pending). */
  | { status: 'none'; lab: string; reason: string };

export const LAB_TERM_ENTRIES: Readonly<Record<string, LabTermEntry>> = {
  AmplitudeLab: {
    status: 'wired',
    lab: "Understanding Level & Amplitude",
    term: "Amplitude",
    plainEnglish:
      "Amplitude is how big the wave is, the height of its swings. Bigger amplitude usually means a louder sound, though how loud we feel it also depends on frequency.",
    glossaryId: "b5abc50e-bdb3-4c2f-be1b-1e571b5adad6",
  },
  FoundationsCourse: {
    status: 'wired',
    lab: "Foundations of Sound",
    term: "Sound",
    plainEnglish:
      "Sound is a vibration that travels through air or another material. Something vibrates, pushes on the air, and the disturbance spreads out as a wave. Your ears pick up these vibrations and your brain hears them. Sound cannot travel through empty space because there is nothing to carry it.",
    glossaryId: "446db798-ef6e-434f-9e39-e18197e18635",
  },
  FoundationsPlayground: {
    status: 'wired',
    lab: "Sound Playground",
    term: "Sound Wave",
    plainEnglish:
      "A sound wave is the back-and-forth pressure ripple that travels through air and lets us hear. The air molecules just vibrate in place and pass the energy along, rather than flying from the source to your ear.",
    glossaryId: "ae191bcd-f5eb-4ec1-ae40-c4cc52e7706a",
  },
  MicLab: {
    status: 'wired',
    lab: "Microphone Principles",
    term: "Microphone (Mic)",
    plainEnglish:
      "A microphone is usually the first link in the audio chain. It turns sound in the air into an electrical signal your gear can work with. The types work in different ways. Condenser mics are sensitive and detailed. Dynamic mics are rugged. Knowing your mics is basic to good recording.",
    glossaryId: "651bcc9f-dd53-4c67-8900-92d119497ad2",
  },
  WaveLab: {
    status: 'wired',
    lab: "Wave Physics Laboratory",
    term: "Acoustics",
    plainEnglish:
      "Acoustics is the physics and science of sound. It explains why some rooms sound great and others are muddy, how sound travels through materials, what happens when sound bounces off walls, and why some frequencies get louder in certain spots. Understanding acoustics helps you control how spaces handle sound.",
    glossaryId: "abbad623-df2d-42a3-92bb-1ce1dd3d20a2",
  },
  SpeakerLab: {
    status: 'wired',
    lab: "Speaker Placement & Coverage",
    term: "Coverage pattern",
    plainEnglish:
      "A coverage pattern is the footprint of sound a speaker throws on the audience. Picture a flashlight beam landing on the seats. Designers shape and aim that footprint to cover people evenly. Sound aimed at walls instead of people is wasted.",
    glossaryId: "1d902c18-a95e-5c78-9277-144b666580ed",
  },
  RoomDesignLab: {
    status: 'wired',
    lab: "Room Design & Monitoring",
    term: "Acoustic Treatment",
    plainEnglish:
      "Acoustic treatment changes how a room sounds by controlling reflections, echoes, and resonances. You add absorbers to kill reflections, diffusers to scatter sound, and bass traps to tame low frequencies. Good treatment makes a room sound controlled but not dead, and clear but not harsh.",
    glossaryId: "f6b731bd-e2ec-4b59-b34a-9909e5fe24c2",
  },
  DigitalLab: {
    status: 'wired',
    lab: "Digital Audio Systems",
    term: "Digital Audio",
    plainEnglish:
      "Digital audio is sound stored as a stream of numbers. To create it, the sound is measured many times per second and each measurement is saved as a number. Once stored this way, the audio can be copied and moved with no added noise or quality loss, something older analog tape could not do. It is also easy to edit. This makes it the foundation of modern recording and live sound systems.",
    glossaryId: "e9071a60-cd10-4b1c-a41f-3f033ce9c421",
  },
  MeterLab: {
    status: 'wired',
    lab: "Visual Audio Analysis",
    term: "Audio Analyzer",
    plainEnglish:
      "An audio analyzer is a tool that listens to or measures an audio signal. It tells you exactly what the signal is doing: how loud it is, what frequencies are present, and how clean it is.",
    glossaryId: "a0b9c0cc-ad43-455c-aabc-8c27750c893e",
  },
  SignalChainLab: {
    status: 'wired',
    lab: "Signal Chain Builder",
    term: "Signal Chain (Signal Path)",
    plainEnglish:
      "The signal chain is the route audio takes: mic, preamp, processing, mixer, output. Knowing the order matters because each stage affects level and tone, and the sequence (for example, EQ before or after compression) changes the result.",
    glossaryId: "985f3b96-2654-4edc-b1be-4652ab4b1448",
  },
  "MeterModule:detective": {
    status: 'wired',
    lab: "Signal Detective",
    term: "Troubleshooting",
    plainEnglish:
      "Troubleshooting is carefully tracking down why the system is not working. You check each part of the chain, from the sound source to the loudspeaker, until you find the problem.",
    glossaryId: "5fcb98b8-b98a-4537-bccd-382bdf630033",
  },
  CableLab: {
    status: 'wired',
    lab: "Cable & Connector Fundamentals",
    // CHANGED 2026-11-15 (D62 adoption plan, item CF-05; owner: "build waves
    // 1 thru 3"): the lab opens on Lesson 1, "what travels", so its card names
    // signal LEVEL. The old row ("Cables (audio)", 655b0ee1-…) defined
    // balanced, coax, shielding, strain relief and gauge before the learner
    // had met any of them. Verbatim glossary text, read from the live row
    // 2026-11-15 (read-only query).
    term: "Audio levels",
    plainEnglish:
      "Audio levels are the signal strengths used across a system. Mic, line, and speaker levels are very different sizes.",
    glossaryId: "3ff09ee6-7282-4506-8957-d3922be6fdd6",
  },
  ConnectorSelectLab: {
    status: 'wired',
    lab: "Audio Connectors & Cable Selection",
    term: "Connector",
    // REWORDED 2026-11-14 (audit quick win 9; owner approval "Begin fixing
    // all bugs found and do obvious ... fixes"): the old line "Each family
    // fits its own jack and carries its own kind of signal" taught the very
    // misconception this lab removes ("A connector's shape does not determine
    // the signal"). The app text leads; the glossary row update is proposed
    // in docs/labs/novice_audit_2026_11_14/fixes/S1_REPORT.md (server change).
    plainEnglish:
      "A connector is the plug-and-socket hardware on the end of a cable. It makes a firm electrical contact you can also undo. Its shape tells you what it fits, not what it carries: the same plug can carry a mic, line, speaker or digital signal. The right connector and cable match the signal and the job.",
    glossaryId: "8538ff6d-d841-50b7-a36b-25ba4d86a137",
  },
  CableInstallLab: {
    status: 'wired',
    lab: "Cable Dressing & Installation",
    term: "Cable dressing",
    // REWORDED 2026-11-14 (audit quick win 9): "neat and tidy" contradicted
    // the lab's first sentence ("not 'make the wires look neat'"). Glossary
    // row update proposed in S1_REPORT.md (server change).
    plainEnglish:
      "Cable dressing means routing, supporting and protecting cables, not just making them look neat. You run them along clear paths, tie them gently in place and label them. This protects the plugs, keeps walkways safe and makes every cable easy to trace and service. It also keeps power and audio lines apart to avoid noise.",
    glossaryId: "2cd72ce8-81c7-472d-8e37-33468dcf4a74",
  },
  PatchbayLab: {
    status: 'wired',
    lab: "Patchbay Signal Flow & Normalling",
    term: "Patch bay",
    plainEnglish:
      "A patch bay brings the inputs and outputs of all your gear onto rows of jacks in one panel. Instead of crawling behind racks to re-cable, you re-route signals by moving short patch cables on the front. The tricky part is 'normalling,' which sets what each jack does when nothing is plugged in. A normalled point passes a default connection straight through until a patch breaks it (on a half-normalled point, only a plug in the input jack does). A non-normalled point connects nothing until you patch it. Good labeling and a logical layout make even a complex studio fast to use.",
    glossaryId: "ecebd487-9163-4e3b-88cd-d7c2ffb280ab",
  },
  GainLabHome: {
    status: 'wired',
    lab: "Gain Staging",
    term: "Gain Staging",
    plainEnglish:
      "Gain staging means balancing levels all the way down the signal chain. The aim is that nothing is too quiet, which would let noise show through, and nothing is too loud, which would clip and distort. If you set the levels right early in the chain, the whole path stays clean.",
    glossaryId: "790bc230-ac66-4df0-9bb4-5b1bb439f87f",
  },
  BeginningMixingLab: {
    status: 'wired',
    lab: "Beginning Mixing",
    term: "Mixing",
    plainEnglish:
      "Mixing is where many tracks become one polished piece. You balance levels, place sounds left to right, shape tone, control dynamics, and add effects. The goal is to make everything work together.",
    glossaryId: "5e7e653d-d01d-4cfa-87e9-b81392f97f67",
  },
  AdvancedMixingLab: {
    status: 'wired',
    lab: "Advanced Mixing",
    term: "Mixing",
    plainEnglish:
      "Mixing is where many tracks become one polished piece. You balance levels, place sounds left to right, shape tone, control dynamics, and add effects. The goal is to make everything work together.",
    glossaryId: "5e7e653d-d01d-4cfa-87e9-b81392f97f67",
  },
  MasteringLab: {
    status: 'wired',
    lab: "Mastering Lab: From Final Mix to Release",
    term: "mastering",
    plainEnglish:
      "Mastering is the last polish before release. It balances loudness and tone so songs sound good everywhere.",
    glossaryId: "198ba359-9c41-4dff-9f94-e9358ef41f60",
  },
  MixingGuides: {
    status: 'wired',
    lab: "Mixing Guides",
    term: "Mixing",
    plainEnglish:
      "Mixing is where many tracks become one polished piece. You balance levels, place sounds left to right, shape tone, control dynamics, and add effects. The goal is to make everything work together.",
    glossaryId: "5e7e653d-d01d-4cfa-87e9-b81392f97f67",
  },
  PreProdLab: {
    status: 'wired',
    lab: "Audio Pre-Production",
    term: "Pre-Production",
    plainEnglish:
      "Pre-production is the planning stage before recording starts. The team sorts out songs, budgets, schedules, and gear. Good planning here saves time and money later. It means fewer surprises once the sessions begin.",
    glossaryId: "0fb3af79-f39d-405b-9abf-61c844330029",
  },
  PostProdLab: {
    status: 'wired',
    lab: "Audio Post-Production",
    term: "Post-production",
    plainEnglish:
      "Post-production is the work after recording ends. Sound gets edited, cleaned, designed, and mixed. Then the finished result is delivered. In film, post-production is a whole phase of its own, often just called 'post.'",
    glossaryId: "02eab4b5-c332-5e14-815e-c951340fcc95",
  },
  SoundSystemsLab: {
    status: 'wired',
    lab: "Sound Systems Lab",
    term: "Sound System",
    plainEnglish:
      "A sound system is all the gear that works together to turn performers' sound into amplified sound for the audience. That means mics, mixer, amps, and speakers, plus the cables tying them together. It is the whole signal chain from input to loudspeaker.",
    glossaryId: "05d8c0bf-b798-4223-b06e-ef323569e412",
  },
  // EQ-06 (owner 2026-11-15: "build waves 1 thru 3", D62 adoption plan): the
  // Equalizer lab's own words, in everyday terms (no longer the glossary row
  // verbatim; the row id still names the term, so its seen flag is unchanged).
  EqLab: {
    status: 'wired',
    lab: "Equalizer",
    term: "Equalizer",
    plainEnglish:
      "An equalizer works like the bass, middle and treble knobs on a stereo. In this lab you control one of those knobs, and you choose which frequencies it works on.",
    glossaryId: "09b3ec3d-8fbe-4a04-8c85-77aa44546a87",
  },
  EqLabHome: {
    status: 'wired',
    lab: "EQ Lab",
    term: "Equalizer",
    plainEnglish:
      "An equalizer boosts or cuts chosen frequencies. It shapes the tone of a sound.",
    glossaryId: "09b3ec3d-8fbe-4a04-8c85-77aa44546a87",
  },
  // CMP-03 (owner 2026-11-15, D62): one plain idea instead of five terms in one
  // breath; still the DYNAMICS device (the glossary row id is unchanged).
  CompressionLab: {
    status: 'wired',
    lab: "Compression",
    term: "Compressor",
    plainEnglish:
      "A compressor is an automatic hand on the volume knob. When a sound gets too loud, the compressor turns it down a little.",
    glossaryId: "037a431c-1b1a-418f-b6c1-51e0cea14a9b",
  },
  // GATE-01 (owner 2026-11-15, D62): the learner tapped Gate, so the card is
  // titled for the gate and says first what it is for.
  GateLab: {
    status: 'wired',
    lab: "Gate / Expander",
    term: "Noise gate",
    plainEnglish:
      "A noise gate mutes the gaps. When the sound drops below a level you set, the gate turns it down, so background hiss goes quiet between the notes.",
    glossaryId: "484e28c0-8ddc-40c8-8f06-347ee12fb285",
  },
  // LIM-01 (owner 2026-11-15, D62): two sentences instead of seven. "Pulled back
  // down" rather than "nothing gets past": this lab has no lookahead, and its
  // own screen says a sharp click can slip a few dB past.
  LimiterLab: {
    status: 'wired',
    lab: "Limiter",
    term: "Limiter",
    plainEnglish:
      "A limiter is a ceiling for loudness. Peaks that reach the line you set are pulled back down to it.",
    glossaryId: "7f621dc4-6d04-4c29-bc61-e6352f8afcd8",
  },
  SmartProcessorsLab: {
    status: 'wired',
    lab: "Smart Processors Lab",
    term: "De-esser",
    plainEnglish:
      "Sibilance is the harsh 'S' sound in words like 'yes,' 'sister,' or 'sound,' and it often sits around 4 to 10 kHz. A de-esser spots this extra sibilance and turns it down. A wideband de-esser turns the whole voice down for a split second on each 'S'. A split-band de-esser turns down only the high band, much like a dynamic EQ. De-essers are key in vocal work, where harsh esses can be distracting.",
    glossaryId: "13de599c-2d67-45b9-8e64-d1a6ebb9219f",
  },
  DelayLab: {
    status: 'wired',
    lab: "Delay",
    term: "delay",
    plainEnglish:
      "A delay records your sound and plays it back a moment later, creating an echo. You set how long the gap is and how many times it repeats. This gives you anything from a single tight echo (a slap-back) to long, rhythmic, fading repeats.",
    glossaryId: "24c2c1b2-9449-4a58-b825-551f3c296a38",
  },
  ReverbLab: {
    status: 'wired',
    lab: "Reverb",
    term: "Reverb",
    plainEnglish:
      "Reverb is the lingering wash a space adds to sound. Clap in a hall and the sound hangs in the air. The reverb effect recreates that tail. It makes a recording with no room sound (a 'dry' recording) seem to live inside a space.",
    glossaryId: "cb2ff829-e4dd-5e37-a73a-68399019727c",
  },
  ChorusLab: {
    status: 'wired',
    lab: "Chorus",
    term: "Chorus",
    // REWORDED 2026-11-15 (owner: "build waves 1 thru 3", D62 item CH-01): the
    // card promised "one singer turning into a small choir" while the lab (and
    // its engine) mixes ONE late copy per side with the dry voice. The card
    // now promises what the picture shows. Glossary row update proposed in
    // docs/labs/beginner_waves_2026_11_15/F7b_REPORT.md.
    plainEnglish:
      "Chorus is an effect that makes one sound seem like more than one. It copies the sound, delays the copy a little, and slowly wobbles that delay, so its pitch drifts. When the copy is mixed with the original, they sound like two players who can never be perfectly together.",
    glossaryId: "d8f9a016-2238-43ee-b5d9-2f1bded98f9c",
  },
  FlangerLab: {
    status: 'wired',
    lab: "Flanger",
    term: "Flanger",
    plainEnglish:
      "A flanger blends a sound with a copy of itself that has a tiny, moving delay. The blend cuts a row of narrow dips (notches), like the gaps in a comb, and sweeps them up and down. It sounds like a jet passing overhead. The name comes from pressing the flange (rim) of a tape reel to slow it by hand.",
    glossaryId: "67a6c870-b40a-588c-a463-02587929385e",
  },
  PhaserLab: {
    status: 'wired',
    lab: "Phaser",
    term: "phaser",
    // REWORDED 2026-11-15 (owner: "build waves 1 thru 3", D62 item PS-01): the
    // eight-sentence glossary row filled the phone before the learner touched
    // anything. The app text leads; the glossary row update is proposed in
    // docs/labs/beginner_waves_2026_11_15/F7b_REPORT.md (server change).
    plainEnglish:
      "A phaser makes a few dips in the sound and sweeps them up and down, which gives a swirling whoosh. More STAGES means more dips.",
    glossaryId: "53870fd2-ddf2-4299-8d29-a0d195e1285e",
  },
  DistortionLab: {
    status: 'wired',
    lab: "Distortion",
    term: "Distortion",
    // REWORDED 2026-11-15 (owner: "build waves 1 thru 3", D62 item DS-04): the
    // card ended on its hardest words ("harmonic and intermodulation
    // content"); it now stops at what the lab shows. Glossary row update
    // proposed in docs/labs/beginner_waves_2026_11_15/F7b_REPORT.md.
    plainEnglish:
      "Distortion is any change to a signal that adds sound the original did not have. Sometimes it sounds nice, like the warm tone of a tube amp or guitar overdrive; sometimes it sounds harsh. Push a sound harder than the equipment can carry and its shape gets squashed; that adds new tones.",
    glossaryId: "f62fc1ed-05ff-4c60-9f4c-f96ec34400e9",
  },
  PhaseLab: {
    status: 'wired',
    lab: "Phase",
    term: "Phase",
    // REWORDED 2026-11-15 (owner: "build waves 1 thru 3", D62 item PH-04): the
    // card opened on "where a wave is in its cycle" and ended on comb
    // filtering and speaker alignment; it now opens on what the learner sees.
    // Glossary row update proposed in docs/labs/beginner_waves_2026_11_15/F7b_REPORT.md.
    plainEnglish:
      "Two copies of a sound can help each other or erase each other. Phase is where a wave is in its up-and-down cycle compared to another wave. When two copies line up (in phase) they add together. When two equal sine waves are half a cycle apart (180 degrees) they cancel.",
    glossaryId: "a3004045-dce0-4e6d-9a51-f1149c4584a3",
  },
  OscillatorLab: {
    status: 'wired',
    lab: "Oscillators",
    term: "Oscillator",
    plainEnglish:
      "An oscillator is the part of a synth that makes the raw sound. It repeats a wave over and over very fast. How fast it repeats sets the pitch. Other parts then shape this tone.",
    glossaryId: "756698a9-f6c4-4719-bdfd-56044d695b83",
  },
  NoiseLab: {
    status: 'wired',
    lab: "Noise",
    // RE-WIRED 2026-11-14 (audit quick win 9; owner approval "Begin fixing
    // all bugs found and do obvious ... fixes"): the "Noise" row (dec16fab…,
    // "everything you didn't want in the signal") contradicted a lab that
    // plays noise ON PURPOSE and teaches its colors first. The live row
    // "noise color" is copied VERBATIM (the coordinator's read-only glossary
    // query of 2026-11-14), so the card agrees with the lab AND the glossary.
    term: "noise color",
    plainEnglish:
      "Noise color tells you how a noise spreads its energy across the frequencies, from low to high. White noise sounds hissy, while pink noise sounds fuller and more balanced.",
    glossaryId: "c4bfb4c2-1bd8-45fc-aebd-33b35b3890de",
  },
  HarmonicLab: {
    status: 'wired',
    lab: "Harmonics",
    term: "Harmonics",
    plainEnglish:
      "Harmonics are extra tones that sit above a note's main pitch. Their frequencies are whole-number multiples of the main note's frequency. The mix of harmonics gives each instrument its own tone color. A flute and a guitar sound different partly because their harmonics differ.",
    glossaryId: "1a3d423e-5d58-4039-88da-8b2d6cd8e6b1",
  },
  FmLab: {
    status: 'wired',
    lab: "FM Synthesis",
    term: "Frequency modulation synthesis",
    plainEnglish:
      "FM synthesis is a way to build sounds by using one fast, wobbling tone to shake the pitch of another tone. That shaking adds many extra tones (overtones), so a plain tone can turn bright, metallic, or bell-like.",
    glossaryId: "79923475-794e-49df-8132-25c70ab44c91",
  },
  ModularLab: {
    status: 'wired',
    lab: "Modular Synth",
    term: "Modular synthesizer",
    plainEnglish:
      "A modular synth is built from separate boxes you wire together. Patch cables decide how the sound flows. Every patch builds a new instrument. Most hardware modulars have no fixed wiring and do not save your patch, and many players like it that way.",
    glossaryId: "d72bd8a0-4b38-5114-b86a-b5a38677b9a1",
  },
  EnvelopeLab: {
    status: 'wired',
    lab: "Sound Envelope & Transients Lab",
    term: "Envelope",
    plainEnglish:
      "The envelope is the shape of a sound's loudness from start to finish. A drum hit has a spiky envelope: a sharp burst that dies away fast. A bowed string has a gentle one that swells and holds. Synthesizers and processors like compressors work by shaping this loudness contour, often described in four stages: attack, decay, sustain, and release.",
    glossaryId: "2497363d-569d-4afb-abd6-f934e723ef84",
  },
  StereoLab: {
    status: 'wired',
    lab: "Stereo Imaging",
    term: "Stereo Imaging",
    plainEnglish:
      "Stereo imaging is where sounds seem to sit between your two speakers. Level and timing differences between the left and right channels place each sound. A good image lets you point to where each instrument sounds like it is.",
    glossaryId: "75592455-aff1-4ec1-9100-a805acac9ee2",
  },
  BinauralLab: {
    status: 'wired',
    lab: "Binaural Panner",
    term: "Binaural rendering",
    plainEnglish:
      "Binaural rendering makes headphone sound seem to come from around you. Each sound is filtered for the left and right ear. The filters copy the way your head and ears change a sound depending on where it comes from. Your brain then hears a direction.",
    glossaryId: "dac286af-6c80-4042-a8bb-83a8976bcfb8",
  },
  AutotuneLab: {
    status: 'wired',
    lab: "Autotune",
    term: "Vocal tuning pass",
    plainEnglish:
      "A vocal tuning pass is a round of fixing sung notes that are slightly out of tune. Software nudges each note to the right pitch, often the nearest note in the song's key.",
    glossaryId: "241fa144-2edc-47f4-99e5-1c02a2b41035",
  },
  TuningLab: {
    status: 'wired',
    lab: "Tuning & Temperament Lab",
    term: "Tuning systems",
    plainEnglish:
      "A tuning system decides the exact pitches used in music. One common system splits the octave into twelve equal steps. Another uses simple whole-number ratios between notes. Musicians measure tiny pitch gaps in units called cents.",
    glossaryId: "5be5e0bc-00d7-4ec5-bdb3-b914fa4ece5f",
  },
  DrumTuningLab: {
    status: 'wired',
    lab: "Drum Tuning Lab",
    term: "Drum Tuning",
    plainEnglish:
      "Drum tuning means tightening or loosening the tension rods, the long screws around a drum head. This sets the drum's pitch and how long it rings. Keeping every rod at the same tension makes the drum sound clean.",
    glossaryId: "3d488ada-1fd3-4c9a-91d9-3a9b2d122d5f",
  },
  CymaticsLab: {
    status: 'wired',
    lab: "Cymatics Lab: Sound Made Visible",
    term: "Cymatics",
    plainEnglish:
      "Cymatics means making sound patterns you can see. You vibrate a plate or liquid with a tone. Sand or water then forms a clear shape. The shape depends on the pitch and the surface. It shows how the surface vibrates.",
    glossaryId: "4affcf19-496b-5463-b7cf-f022e62e538f",
  },
  HarmonographLab: {
    status: 'wired',
    lab: "Harmonograph",
    term: "Harmonograph",
    plainEnglish:
      "A harmonograph draws pictures with swinging pendulums. One pendulum moves the pen and another moves the paper. Musical ratios between the swings draw beautiful looping figures. As the swinging dies down, the drawing spirals inward.",
    glossaryId: "20aaf2d0-6a59-5d55-b39e-2f0ead18f687",
  },
  BassLab: {
    status: 'wired',
    lab: "Bass Guitar Physics",
    term: "String length",
    plainEnglish:
      "String length is how much of the string is free to vibrate. A shorter length means a higher pitch. Halve the length and the note jumps an octave. Pressing a fret just shortens the vibrating part.",
    glossaryId: "e2db8c3d-790d-50d1-91d0-2d00fb3f10e6",
  },
  MicSelectLab: {
    status: 'wired',
    lab: "Microphone Selection Lab",
    term: "Mic Technique",
    plainEnglish:
      "Mic technique is the skill of picking the right mic and putting it in the right place to get the sound you want. It is the part of recording that happens before any knob on the console is touched.",
    glossaryId: "786545cf-6e0b-4b3e-9d3c-cf2fb1ec561c",
  },
  "MikingHub:drums": {
    status: 'wired',
    lab: "Membranophones (Miking Lab 1)",
    term: "miking",
    plainEnglish:
      "Miking means choosing and placing microphones on a source. Distance and angle change the tone and room sound.",
    glossaryId: "a40d40b1-35b3-496c-b488-65163b445bed",
  },
  "MikingHub:percussion": {
    status: 'wired',
    lab: "Idiophones (Miking Lab 2)",
    term: "miking",
    plainEnglish:
      "Miking means choosing and placing microphones on a source. Distance and angle change the tone and room sound.",
    glossaryId: "a40d40b1-35b3-496c-b488-65163b445bed",
  },
  "MikingHub:winds": {
    status: 'wired',
    lab: "Aerophones (Miking Lab 3)",
    term: "miking",
    plainEnglish:
      "Miking means choosing and placing microphones on a source. Distance and angle change the tone and room sound.",
    glossaryId: "a40d40b1-35b3-496c-b488-65163b445bed",
  },
  "MikingHub:strings": {
    status: 'wired',
    lab: "Chordophones (Miking Lab 4)",
    term: "miking",
    plainEnglish:
      "Miking means choosing and placing microphones on a source. Distance and angle change the tone and room sound.",
    glossaryId: "a40d40b1-35b3-496c-b488-65163b445bed",
  },
  "MikingHub:ensembles": {
    status: 'wired',
    lab: "Voice & Ensemble (Miking Lab 5)",
    term: "miking",
    plainEnglish:
      "Miking means choosing and placing microphones on a source. Distance and angle change the tone and room sound.",
    glossaryId: "a40d40b1-35b3-496c-b488-65163b445bed",
  },
  "MikingHub:field": {
    status: 'wired',
    lab: "Foley, Field & Scientific (Miking Lab 6)",
    term: "miking",
    plainEnglish:
      "Miking means choosing and placing microphones on a source. Distance and angle change the tone and room sound.",
    glossaryId: "a40d40b1-35b3-496c-b488-65163b445bed",
  },
  "MikingHub:broadcast": {
    status: 'wired',
    lab: "Sports & Broadcast (Miking Lab 7)",
    term: "miking",
    plainEnglish:
      "Miking means choosing and placing microphones on a source. Distance and angle change the tone and room sound.",
    glossaryId: "a40d40b1-35b3-496c-b488-65163b445bed",
  },
  SpeechLab: {
    status: 'wired',
    lab: "Speech & Voice Lab",
    // RE-WIRED 2026-11-14 (checker K4: the Speech lab opened on a "Miking"
    // card — the miking row, shared with the Miking labs). Its first screen
    // is THE SPEECH SYSTEM, so the live row "Source-filter model" is copied
    // VERBATIM (coordinator's read-only glossary lookup, 2026-11-14).
    term: "Source-filter model",
    plainEnglish:
      "Speech has two parts working together. A source makes a raw buzz or hiss. The vocal tract shapes it like a filter. Together they make vowels and consonants.",
    glossaryId: "1ae9fda0-87df-4e8a-9bf3-78a71ebd39cf",
  },
  TubeLab: {
    status: 'wired',
    lab: "Vacuum Tube Fundamentals",
    term: "Vacuum tube",
    plainEnglish:
      "A vacuum tube (valve) is a sealed, air-free bulb (called the envelope). A heated cathode sends electrons to a plate, and grids control that flow. It does the amplifying inside tube amps, tube preamps, and tube mics.",
    glossaryId: "687b7510-a5fb-4bef-b058-ce3a3e651c12",
  },
  AmpLab: {
    status: 'wired',
    lab: "Amplifier Principles Lab",
    term: "Amplifier",
    plainEnglish:
      "An amplifier takes a weak signal from a mic, instrument, or line source, and boosts it to a level that can drive speakers or recording gear. Common types are mic preamps (large, low-noise boosts for tiny mic signals), line amps (to boost or buffer line-level signals), and power amps (to drive speakers). A clean amp adds almost no color: it delivers a larger copy of the signal, with the energy coming from its power supply.",
    glossaryId: "a3eb56c6-2f33-41af-ba4c-382a3a6350c8",
  },
  EarTrainingLab: {
    status: 'wired',
    lab: "Ear Training Lab",
    term: "ear training",
    plainEnglish:
      "Ear training means practicing how you listen, the way a musician practices hearing pitch. You listen to known changes over and over until you recognize them instantly. Then you can hear a boost at a certain frequency, or too much compression, and name it. A vague feeling about a sound becomes a clear decision at the mixer.",
    glossaryId: "c9f87f96-20eb-44a4-a8fe-5465e49816a2",
  },
  // DJ Systems Lab came from dj-lab after the 2026-10-19 rulings (merged 2026-10-21);
  // live glossary row read 2026-10-21. Term "DJ Mixer" per the 2026-10-19 plan (SESSION_HANDOFF_2026-10-19).
  DJSystemsLab: {
    status: 'wired',
    lab: "DJ Systems Lab",
    term: "DJ Mixer",
    plainEnglish:
      "A DJ mixer sits in the middle of the setup and blends two or more music sources. It has the faders, EQ, crossfader, and a headphone preview you use to mix one track into the next.",
    glossaryId: "ab13a9ab-8847-4d93-94ca-b8488dae0f96",
  },
  // The two labs listed 2026-11-13 [MD:D60]: HOLD — no popup until a live
  // glossary row is read and copied VERBATIM with its id (nobody read the
  // live glossary for them; nothing here is a paraphrase). "Game audio" is a
  // live glossary entry by its exact name (gaTerms.ts, checked 2026-11-12);
  // the Stage Plot candidates have not been checked against the glossary.
  GameAudioLab: { status: 'hold', lab: "Game Audio Lab", candidates: ["Game audio", "Interactive audio", "Audio Middleware"], suggested: "Game audio" },
  StagePlotLab: { status: 'hold', lab: "Stage Plot and Channel Designer", candidates: ["Stage plot", "Input list", "Channel list"], suggested: null },
  // Safety & Electrical (Phase 6, owner's go 2026-12-15, must-do D89): the two
  // labs are on the menu only while safetyElectricalVisible() (labCatalog.ts).
  // No glossary row has been chosen and copied verbatim for either, so NO
  // popup (HOLD), the Game Audio / Stage Plot precedent. The Grounding
  // candidates are exact live glossary names the lab's own lessons link to
  // (Comp A check 2026-11-29); the Safety lab's terms are mostly unverified
  // (Comp A check sent 2026-12-01), so it has no candidate yet.
  ProAudioSafetyLab: { status: 'hold', lab: "Pro Audio Safety Lab", candidates: [], suggested: null },
  // Electronics Workbench (Phase 6, owner's go 2026-12-20): on the menu only while electronicsBenchVisible().
  // No glossary row chosen and copied verbatim yet, so NO popup (HOLD), the same precedent.
  ElectronicsWorkbenchLab: { status: 'hold', lab: "Electronics Workbench", candidates: [], suggested: null },
  GroundingElectricalLab: { status: 'hold', lab: "Grounding & Electrical Fundamentals", candidates: ["Ground loop", "Equipment Grounding Conductor", "GFCI"], suggested: null },
  // Owner 2026-10-19: the Calculator lab gets NO glossary popup.
  CalcLab: { status: 'none', lab: "Audio Calculator Laboratory", reason: "owner 2026-10-19: no glossary popup for the calculator lab" },
};
