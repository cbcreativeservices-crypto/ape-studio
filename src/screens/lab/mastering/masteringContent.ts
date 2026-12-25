/**
 * Mastering Lab — CONTENT (owner spec 2026-10-01: "Mastering Lab: From Final
 * Mix to Release"). Pure data, no React: the module list, every scenario /
 * check with its answer key, the role comparison, the control map, the tool
 * shelf, the delivery contexts and the fictional EP of Module 8. Pinned by
 * test/masteringLabContent.test.ts (answer keys consistent, no hard-coded
 * "the" loudness target).
 *
 * WORDING RULES (owner, hard):
 *  • Never a streaming / CD / vinyl / broadcast loudness or spec as THE rule.
 *    Where a number appears it is an EXAMPLE to verify against the
 *    destination's CURRENT specification. Technical constants that are
 *    facts (Red Book 16-bit/44.1 kHz, BS.1770, R128 / A/85 existing) are fine.
 *  • Monitoring-level guidance protects hearing. Nothing encourages loud.
 *  • Mastering is not simply "making it louder".
 */

export type MasteringModuleId = 'what' | 'roles' | 'room' | 'tools' | 'workflow' | 'loudness' | 'release' | 'project';

export type MasteringModule = { id: MasteringModuleId; num: number; title: string; short: string; objective: string; takeaway: string };

export const MASTERING_MODULES: readonly MasteringModule[] = [
  {
    id: 'what', num: 1, title: 'What mastering is', short: 'WHAT',
    objective: 'Find where mastering sits in a project, what it can and can’t change, and why a louder version isn’t automatically a better one.',
    takeaway: 'Mastering is the final listening, decision-making and delivery stage. It can shape the whole program; it cannot rebalance the parts of a stereo mix. When one element is wrong, ask for a mix revision.',
  },
  {
    id: 'roles', num: 2, title: 'Two roles', short: 'ROLES',
    objective: 'Tell mixing and mastering apart by what each one controls, so you know which one can fix a given problem.',
    takeaway: 'The mixing engineer shapes relationships among tracks; the mastering engineer evaluates the finished program and prepares it for release. Even when one person does both jobs, what they listen for and what they can change are different.',
  },
  {
    id: 'room', num: 3, title: 'Room and monitoring', short: 'ROOM',
    objective: 'Start with the room, not the gear list: acoustic control, main and second monitors, a listening level you can repeat, and the whole playback path.',
    takeaway: 'Your judgment is only as good as the room and the listening level you work with. Build the monitoring path in order, keep the level sensible and consistent, and treat headphones and small speakers as checks, not the reference.',
  },
  {
    id: 'tools', num: 4, title: 'Mastering equipment and tools', short: 'TOOLS',
    objective: 'Sort mastering tools by the decisions they help you make, and choose a tool or your next check from what you hear — not from a preset.',
    takeaway: 'There is no required chain of tools. Use EQ for tone, dynamics for density and control, stereo tools for width with a mono check, and meters to verify. Choose each tool by the goal, and confirm the result by listening.',
  },
  {
    id: 'workflow', num: 5, title: 'The mastering workflow', short: 'FLOW',
    objective: 'Walk through a typical session from receiving the mix to the final check, comparing your version with the original mix at the same loudness.',
    takeaway: 'Receive and inspect, listen before touching anything, decide whether the mix is ready, change only what serves the goal, set the track order, export to the current spec, and check the exported files before you send them.',
  },
  {
    id: 'loudness', num: 6, title: 'Loudness and translation', short: 'LOUD',
    objective: 'Read peak, true peak, loudness and dynamic range in plain words, and compare a louder master with a quieter one fairly, at the same loudness.',
    takeaway: 'The right loudness depends on the content and the destination. Normalization at playback does not make careful mastering pointless, because the processing still changes dynamics and sound. Translation checks still matter.',
  },
  {
    id: 'release', num: 7, title: 'Mastering for release', short: 'RELEASE',
    objective: 'Deliver the right file for each destination — streaming, CD, vinyl, broadcast or picture, plus alternate versions — by checking today’s requirements instead of assuming one setting.',
    takeaway: 'Every destination has its own current specification, and every client has their own requests. Confirm both, deliver exactly what they call for, and document what you delivered.',
  },
  {
    id: 'project', num: 8, title: 'Putting it all together', short: 'PROJECT',
    objective: 'Master a short fictional release from start to finish: read the brief, sort the problems, choose your checks and tools, set the track order, plan the delivery and do a final check.',
    takeaway: 'A mastering job is a series of decisions. Check each one by listening and with a meter, then finish with files the client can use.',
  },
];

export const masteringModuleById = (id: string): MasteringModule => MASTERING_MODULES.find((m) => m.id === id) ?? MASTERING_MODULES[0];

/* ── scenarios and checks ────────────────────────────────────────────────── */

/** One decision item. `correct` is BY VALUE (never by index) so re-ordering
 *  the options can never silently change the answer. */
export type Scenario = {
  id: string;
  moduleId: MasteringModuleId;
  prompt: string;
  options: readonly string[];
  correct: string;
  explain: string;
};

/** Module 1 — "Mix issue or mastering issue?" */
export const TRIAGE_OPTIONS = ['Mastering adjustment', 'Mix revision', 'Ask the client first'] as const;

export const TRIAGE_SCENARIOS: readonly Scenario[] = [
  { id: 't1', moduleId: 'what', prompt: 'The whole mix sounds slightly dull next to the reference the client sent, on every system in the room.', options: TRIAGE_OPTIONS, correct: 'Mastering adjustment', explain: 'A broad, program-wide tonal shift is exactly what a mastering EQ addresses — gently, on the whole stereo file.' },
  { id: 't2', moduleId: 'what', prompt: 'The lead vocal sits 3 dB too low in the chorus only; everything else is right.', options: TRIAGE_OPTIONS, correct: 'Mix revision', explain: 'A stereo master gives you no separate control over the vocal. Anything that raises the vocal also raises the other sounds in its range. Ask for a revised mix or a vocal-up version (the same mix with the vocal louder).' },
  { id: 't3', moduleId: 'what', prompt: 'Track 3 arrives 2 dB quieter than the rest of the set, but internally it is well balanced.', options: TRIAGE_OPTIONS, correct: 'Mastering adjustment', explain: 'Consistency ACROSS tracks is a mastering job: level and tone between songs are balanced at this stage.' },
  { id: 't4', moduleId: 'what', prompt: 'The file is labeled "final" but the version number is lower than the one in the email thread.', options: TRIAGE_OPTIONS, correct: 'Ask the client first', explain: 'Mastering the wrong version wastes everyone\'s time. Confirm the approved version before listening critically.' },
  { id: 't5', moduleId: 'what', prompt: 'A snare hit in bar 12 is distorted — the clipping is on the snare only, not the bus.', options: TRIAGE_OPTIONS, correct: 'Mix revision', explain: 'Distortion baked into one element cannot be cleanly removed from a stereo file. The mixer can fix it at the source: lower the gain that clips, or repair or replace the hit.' },
  { id: 't6', moduleId: 'what', prompt: 'The ending fades too slowly for the client\'s taste; the recording itself is clean.', options: TRIAGE_OPTIONS, correct: 'Mastering adjustment', explain: 'Fades, tops and tails (trimming the start and end) are routine mastering edits on the stereo program.' },
  { id: 't7', moduleId: 'what', prompt: 'The mix peaks at −0.1 dBFS with a limiter already on the mix bus, and the client says "make it competitive".', options: TRIAGE_OPTIONS, correct: 'Ask the client first', explain: 'Ask for two things first: the mix WITHOUT the bus limiter, and what "competitive" means to the client (a reference, a destination). Limiting a mix that is already limited squeezes its dynamics even more.' },
  { id: 't8', moduleId: 'what', prompt: 'The stereo image is a little narrow across the whole song and the client wants it wider.', options: TRIAGE_OPTIONS, correct: 'Mastering adjustment', explain: 'Program-wide width can be adjusted in mastering — with a mono-compatibility check before and after.' },
];

/** Module 2 — "Who has control of that?" */
export type ControlOwner = 'mix' | 'master' | 'either';
/** `short` is the dock-key / lane name: unique, ≤ 9 characters. */
export type ControlItem = { id: string; label: string; short: string; owner: ControlOwner; why: string; stage: 'tracks' | 'bus' | 'master' | 'delivery' };

export const CONTROL_ITEMS: readonly ControlItem[] = [
  { id: 'vocalLevel', label: 'Lead vocal level', short: 'VOCAL', owner: 'mix', stage: 'tracks', why: 'The vocal has its own channel in the mix. The stereo master has no separate control for it.' },
  { id: 'snareTone', label: 'Snare tone', short: 'SNARE', owner: 'mix', stage: 'tracks', why: 'An EQ on the snare channel changes the snare. A mastering EQ at the same frequency changes everything there — vocal consonants, guitars, all of it.' },
  { id: 'bassSub', label: 'Bass vs kick relationship', short: 'BASS/KICK', owner: 'mix', stage: 'tracks', why: 'The bass and the kick share one range, so only the mix can change one without the other.' },
  { id: 'brightness', label: 'Overall brightness', short: 'BRIGHT', owner: 'master', stage: 'master', why: 'A broad tilt or shelf on the whole program is the classic mastering move.' },
  { id: 'level', label: 'Overall level and density', short: 'LEVEL', owner: 'master', stage: 'master', why: 'Program loudness and peak control for the destination are set at mastering — and judged at matched level.' },
  { id: 'spacing', label: 'Track spacing and running order', short: 'ORDER', owner: 'master', stage: 'delivery', why: 'Sequencing the release — order, gaps, crossfades — is mastering work.' },
  { id: 'format', label: 'Delivery file format', short: 'FORMAT', owner: 'master', stage: 'delivery', why: 'Sample rate, bit depth, dither and container (the file type, such as WAV) are chosen at delivery to meet the destination\'s current requirements.' },
  { id: 'width', label: 'Stereo width of the whole mix', short: 'WIDTH', owner: 'either', stage: 'bus', why: 'Both engineers can change the width of the whole mix. The mixer can also widen one element. Mastering can only widen everything at once, with a mono check.' },
  { id: 'busComp', label: 'Mix-bus "glue" compression', short: 'BUS COMP', owner: 'either', stage: 'bus', why: 'A mixer may run bus compression while mixing; a mastering engineer may add gentle compression too. Do not add a second compressor blindly: ask what is already on the bus.' },
  { id: 'fades', label: 'Fade-outs, tops and tails', short: 'FADES', owner: 'master', stage: 'delivery', why: 'Editing the stereo program for release is a mastering task.' },
];

export const CONTROL_OWNER_LABEL: Record<ControlOwner, string> = { mix: 'Mixing engineer', master: 'Mastering engineer', either: 'Either — with different reach' };

export const ROLE_SCENARIOS: readonly Scenario[] = [
  { id: 'r1', moduleId: 'roles', prompt: 'A client asks the mastering engineer to "bring the snare forward". What is the honest answer?', options: ['Boost the snare\'s frequencies with the mastering EQ and compare', 'Ask the mixer for a revision, or for a snare-up alternate', 'Add a transient shaper on the whole master and ride it per section'], correct: 'Ask the mixer for a revision, or for a snare-up alternate', explain: 'Any mastering change at the snare\'s frequencies also changes the vocal and guitars. Only the mix has separate control of the snare.' },
  { id: 'r2', moduleId: 'roles', prompt: 'Which of these is a MASTERING perspective rather than a mixing one?', options: ['How do these eight songs sit next to each other?', 'Does the bass sit under the kick in the choruses?', 'Is the reverb on the lead vocal too long for the verses?'], correct: 'How do these eight songs sit next to each other?', explain: 'Mastering judges the program as a whole and across a collection; the other two are relationships inside one mix.' },
  { id: 'r3', moduleId: 'roles', prompt: 'A small project has one person mixing AND mastering. What still changes between the two jobs?', options: ['Nothing — it is the same session, the same ears, the same room', 'The listening perspective and the available control', 'Only the plugins and the template they load'], correct: 'The listening perspective and the available control', explain: 'The roles can overlap in smaller projects, but in mastering you listen to the finished stereo program with fresh ears and work on it as a whole.' },
  { id: 'r4', moduleId: 'roles', prompt: 'Mastering is best described as…', options: ['Making the approved mix as loud as the references', 'The final evaluation, adjustment and delivery of the approved mix', 'Re-mixing the song with better plugins, a fresh template and new ears'], correct: 'The final evaluation, adjustment and delivery of the approved mix', explain: 'Loudness is only one of many mastering decisions. It does not define the job.' },
];

/** Module 3 — room and monitoring */
export const ROOM_SCENARIOS: readonly Scenario[] = [
  { id: 'm1', moduleId: 'room', prompt: 'Two versions sound different, but you listened to the second one 6 dB louder. What do you know?', options: ['The second is better — you heard the difference clearly', 'Nothing yet — match the levels and listen again', 'The first has less bass and a little less air'], correct: 'Nothing yet — match the levels and listen again', explain: 'Louder sounds fuller and brighter. A comparison at different levels tells you which one is louder, not which one is better.' },
  { id: 'm2', moduleId: 'room', prompt: 'Which monitoring level is a sensible working level for a long session?', options: ['As loud as the client likes it, so they hear what they paid for', 'A consistent, moderate level you can repeat day to day', 'As quiet as possible, so nothing fatigues over the day'], correct: 'A consistent, moderate level you can repeat day to day', explain: 'At a repeatable, moderate level, your comparisons mean something, your ears tire less, and your hearing is protected. Very quiet listening makes a good balance seem too thin.' },
  { id: 'm3', moduleId: 'room', prompt: 'Headphones in a mastering room are…', options: ['The reference, because they take the room and its modes out of the picture', 'A supplementary check, not a replacement for monitors in a treated room', 'Never used — a mastering room has monitors for a reason'], correct: 'A supplementary check, not a replacement for monitors in a treated room', explain: 'Headphones reveal detail and are a translation check. You still judge stereo image, low frequencies and level on the monitors in the main room.' },
  { id: 'm4', moduleId: 'room', prompt: 'Where does the DAW sit in the monitoring path?', options: ['After the monitor controller, where the level is already set', 'At the start: playback → conversion → level → amplification → air', 'Between the power amplifier and the speakers, before the air'], correct: 'At the start: playback → conversion → level → amplification → air', explain: 'The file is read in software first; it is converted, level-controlled, amplified and finally turned into sound in the air. Real systems vary in the middle.' },
  { id: 'm5', moduleId: 'room', prompt: 'Low-frequency problems in a listening room most often come from…', options: ['The converter, or the clocking between the converter and the DAW', 'Room modes and boundary reflections', 'The DAW\'s sample rate and buffer size'], correct: 'Room modes and boundary reflections', explain: 'Bass behavior is set by the room dimensions and where the speakers and listener sit. Treatment and placement are the real fix; room-correction EQ can only tame a peak at one seat.' },
];

/** Module 4 — "Choose a tool for the job" */
export const TOOL_OPTIONS = ['Broad EQ (shelf or tilt)', 'Narrow corrective EQ', 'Gentle compression', 'Peak limiter', 'Stereo width / M-S tool', 'Level trim + loudness meter', 'Phase correlation / mono check', 'Listen on another system first'] as const;

export const TOOL_SCENARIOS: readonly Scenario[] = [
  { id: 'k1', moduleId: 'tools', prompt: 'Goal: fix a whole song that sounds slightly warm and dull next to the reference.', options: TOOL_OPTIONS, correct: 'Broad EQ (shelf or tilt)', explain: 'When the whole song leans warm or bright, use a broad EQ move. Then listen again at matched level before you decide whether it helped.' },
  { id: 'k2', moduleId: 'tools', prompt: 'Goal: match track 4 to its neighbors. It is 2.5 dB quieter and otherwise fine.', options: TOOL_OPTIONS, correct: 'Level trim + loudness meter', explain: 'Consistency between tracks is a level decision. Set it by ear and check it with a loudness meter. It is not a job for a compressor.' },
  { id: 'k3', moduleId: 'tools', prompt: 'Goal: control one unexpected peak in the bridge that is 2 dB above every other peak in the song.', options: TOOL_OPTIONS, correct: 'Peak limiter', explain: 'A limiter suits a single stray peak: it takes a dB or two off that one moment without adding density to the whole song. A manual clip-gain edit (turning down only that moment) can be even more transparent.' },
  { id: 'k4', moduleId: 'tools', prompt: 'Goal: reduce a resonant ring at one frequency, heard every time the toms play (the mixer is not available).', options: TOOL_OPTIONS, correct: 'Narrow corrective EQ', explain: 'A narrow problem needs a narrow tool. When the mixer IS available, ask them first, because the tom channel is the best place to fix it.' },
  { id: 'k5', moduleId: 'tools', prompt: 'Goal: find out what is lost when left and right are summed into one channel. The mix feels wide and exciting in the room.', options: TOOL_OPTIONS, correct: 'Phase correlation / mono check', explain: 'Before you widen a mix, check how it sounds in mono (left and right summed). A wide mix that collapses on a phone speaker has a problem the room hid.' },
  { id: 'k6', moduleId: 'tools', prompt: 'Goal: tighten up a loose song. Its transients poke out unevenly and the mix never quite sits together.', options: TOOL_OPTIONS, correct: 'Gentle compression', explain: 'Gentle compression on the whole mix can hold it together and shape it. Compare at matched level, so you judge the added density and not just extra volume.' },
  { id: 'k7', moduleId: 'tools', prompt: 'Goal: find out whether the low end is really heavy or the room is exaggerating it.', options: TOOL_OPTIONS, correct: 'Listen on another system first', explain: 'When the doubt is about the ROOM, check on another system before you reach for a tool.' },
];

/** ONE NAME PER GROUP (MA-02, owner 2026-11-15: "build waves 1 thru 3", D62):
 *  each title is the dock / readout name (mod4Tools TOOL_SHORT) in sentence
 *  case, so the card, the tray, the dock and the TOOL readout agree. The words
 *  the old titles carried ("playback", "chain", "spatial", "analysis") live in
 *  the decision line and the items. */
export const TOOL_GROUPS: readonly { id: string; title: string; decision: string; items: readonly string[] }[] = [
  { id: 'playback', title: 'Editing', decision: 'Hear it, cut it, export it', items: ['DAW or mastering editor', 'Session management and versioning', 'Playback, editing, fades', 'Export and render'] },
  { id: 'monitor', title: 'Monitors', decision: 'Trust what you hear, through the whole monitoring chain', items: ['Converters', 'Monitor controller', 'Loudspeakers in a treated room', 'Headphones (supplementary)'] },
  { id: 'eq', title: 'EQ', decision: 'Tonal balance and correction', items: ['Broad shelves and tilt', 'Narrow correction', 'Dynamic / linear-phase variants'] },
  { id: 'dyn', title: 'Dynamics', decision: 'Density, control, peaks', items: ['Compression (gentle, program)', 'Limiting (peak / true-peak ceiling)', 'Multiband and other dynamics tools'] },
  { id: 'stereo', title: 'Stereo', decision: 'Width and balance, checked in mono', items: ['Mid/side width', 'Channel balance', 'Mono-compatibility check'] },
  { id: 'meters', title: 'Meters', decision: 'Verify by analysis, never guess', items: ['Sample-peak and true-peak meters', 'Loudness meter (BS.1770 family)', 'Phase correlation', 'Spectrum analyzer'] },
  { id: 'analog', title: 'Analog (optional)', decision: 'Tone color, and a different way to make the same decisions', items: ['Analog EQ and compressors', 'Converters and routing', 'Neither analog nor digital is "better" — they are different'] },
];

/** Module 5 — "Ready, or revision?" the delivered-mix inspection */
export type MixInspection = { field: string; value: string; flag?: string };

export const INSPECTION_SHEET: readonly MixInspection[] = [
  { field: 'File', value: 'NightSignal_Mix_v7_FINAL.wav' },
  { field: 'Approved version (email)', value: 'v8', flag: 'Version mismatch — confirm before listening critically.' },
  { field: 'Format', value: 'WAV, 24-bit, 48 kHz, stereo' },
  { field: 'Sample peak', value: '−0.1 dBFS', flag: 'Almost no headroom — ask whether a bus limiter is on the mix.' },
  { field: 'DC offset / head and tail', value: 'DC −0.1 %; 0.4 s silence at the head, 2.1 s at the tail', flag: 'Small here, and safe. Check the peak meter and the DC offset BEFORE you turn the monitors up: a large DC step or a hot start can damage a speaker.' },
  { field: 'Notes from the mixer', value: '"Limiter on the mix bus for the client; can send it without."', flag: 'Request the version without the bus limiter.' },
  { field: 'References supplied', value: 'Two commercial tracks + a note on the vibe' },
  { field: 'Delivery requirements', value: '"Streaming and a CD-R for the launch party"', flag: 'Confirm the CURRENT distributor spec and whether a DDP (a set of CD master files) or a disc is wanted.' },
];

export const WORKFLOW_SCENARIOS: readonly Scenario[] = [
  { id: 'w1', moduleId: 'workflow', prompt: 'The delivered mix peaks at −0.1 dBFS and the mixer says a limiter is on the 2-bus (the mix bus). First move?', options: ['Master the file as delivered, limiter and all', 'Ask for the mix without the bus limiter', 'Add a second limiter after the one on the bus'], correct: 'Ask for the mix without the bus limiter', explain: 'Inspection comes before processing. A limited mix hides the dynamics you are being asked to shape.' },
  { id: 'w2', moduleId: 'workflow', prompt: 'When should the first full listen happen?', options: ['After a starting EQ is in place, so you hear the direction', 'Before any processing, on the whole mix', 'After loudness is set, so the level is representative'], correct: 'Before any processing, on the whole mix', explain: 'Listen first, note strengths and concerns, compare to the goals and references. Processing follows the listening, never the other way around.' },
  { id: 'w3', moduleId: 'workflow', prompt: 'You added a 1 dB high shelf and it sounds better. Before you keep it, you should…', options: ['Bypass it and compare at matched playback level', 'Add 1 dB more and see whether it keeps improving', 'Move on — it sounded better, and that is the test'], correct: 'Bypass it and compare at matched playback level', explain: 'A shelf changes level as well as tone. Bypassing it at matched level is the only fair way to judge the change in tone.' },
  { id: 'w4', moduleId: 'workflow', prompt: 'The exports are rendered. What is the last step before sending?', options: ['Nothing — the DAW rendered them from the approved session', 'Reopen and audition every exported file', 'Normalize them all to one loudness number'], correct: 'Reopen and audition every exported file', explain: 'Check the starts, ends, fades, channel count, file names, metadata and requested limits. Quality control is done on the files you actually send, not on the session that made them.' },
  { id: 'w5', moduleId: 'workflow', prompt: 'A track in the set is clearly the strongest; the client wants it first. Where is that decided?', options: ['In the mix, by the mix engineer', 'In sequencing, with the client', 'By the distributor, at upload'], correct: 'In sequencing, with the client', explain: 'Order, spacing and fades are shaped at mastering — a decision made with the client, not for them.' },
];

/** Module 6 — loudness, dynamics, translation */
export const LOUDNESS_SCENARIOS: readonly Scenario[] = [
  { id: 'l1', moduleId: 'loudness', prompt: 'A sample-peak meter reads −0.3 dBFS; a true-peak meter reads +0.4 dBTP on the same file. Which is right?', options: ['The sample-peak meter — it reads the actual samples in the file', 'Both — true peak estimates the waveform between samples', 'Neither — two meters on one file disagree all the time'], correct: 'Both — true peak estimates the waveform between samples', explain: 'The waveform rebuilt from the samples can rise higher than the samples themselves. These inter-sample peaks are real after conversion, which is why engineers set a true-peak ceiling.' },
  { id: 'l2', moduleId: 'loudness', prompt: '"Integrated loudness" in LUFS is best described as…', options: ['The loudest moment of the program, on a slow meter', 'A gated, frequency-weighted average of the whole program', 'The RMS of the left channel over the whole program'], correct: 'A gated, frequency-weighted average of the whole program', explain: 'The ITU-R BS.1770 standard uses K-weighting (a filter based on how we hear), 400 ms blocks and gating (skipping the very quiet parts). The result is one number for how loud the whole piece is, not how loud its peak is.' },
  { id: 'l3', moduleId: 'loudness', prompt: 'A streaming service normalizes playback loudness. Does heavy limiting still change the result?', options: ['No — normalization undoes whatever the limiter did', 'Yes — normalization only changes the playback gain', 'Only on CD, where nothing is normalized at all'], correct: 'Yes — normalization only changes the playback gain', explain: 'The dynamics and sound of the limited version stay limited. Normalization is a volume setting: it cannot bring back transients the limiter took away. A heavily limited master can end up played at the same loudness as, or quieter than, a dynamic one — and services differ on whether they turn quiet masters up.' },
  { id: 'l4', moduleId: 'loudness', prompt: 'The correct loudness target for a master depends on…', options: ['One universal number everyone in the industry uses', 'The content and the destination\'s current requirements', 'The limiter brand and the preset it shipped with'], correct: 'The content and the destination\'s current requirements', explain: 'A solo piano piece, a podcast and a dense rock mix do not share one number. Destinations publish their requirements, and these can change, so verify them each time.' },
  { id: 'l5', moduleId: 'loudness', prompt: 'You check the master on earbuds and it sounds thin. What should you do?', options: ['Add bass to the master until the earbuds sound right', 'Note it as a translation observation; decide in the room', 'Start the master over, since it must be wrong'], correct: 'Note it as a translation observation; decide in the room', explain: 'The earbuds are a check, not the reference. Headphone, small-speaker and car checks show how a master translates to other systems; the decision is still made in the accurate room.' },
];

/** Module 7 — delivery contexts and the checklist builder */
export type Destination = { id: string; name: string; brief: string; confirm: readonly string[]; facts: readonly string[]; examples: readonly string[] };

export const DESTINATIONS: readonly Destination[] = [
  {
    id: 'streaming', name: 'Streaming / digital distribution',
    brief: 'Client: "Releasing the EP through a distributor to all the usual services next month."',
    confirm: ['The distributor\'s CURRENT file spec (format, bit depth, sample rate)', 'The services\' current loudness and true-peak guidance — verify today, not from memory', 'Track titles, ISRC codes (each recording’s ID code) and artwork from the client', 'Explicit / clean flags and alternate versions requested', 'Whether a high-resolution deliverable is wanted as well', 'That 24-bit files are dithered too: going from the DAW’s 32-bit float to 24-bit is a reduction'],
    facts: ['Loudness is described in LUFS / LKFS per ITU-R BS.1770 across the industry.', 'Many services normalize playback loudness, most with a plain gain change that leaves the master\'s dynamics unchanged.'],
    examples: ['A distributor may ask for 16-bit or 24-bit WAV at 44.1 kHz. Read the current spec sheet.', 'A true-peak ceiling around −1 dBTP is commonly quoted as a safety margin; some services suggest −2 dBTP for louder masters. Confirm the destination\'s current spec.'],
  },
  {
    id: 'cd', name: 'CD preparation',
    brief: 'Client: "500 CDs for the tour merch table."',
    confirm: ['The pressing plant\'s accepted master format (DDP image is common — confirm)', 'Track order, gaps and index points approved by the client', 'Whether CD-Text is wanted (titles shown on the player’s display)', 'An ISRC per track and the UPC/EAN (barcode number) for the release', 'Whether a reference disc is wanted for approval', 'Total program time against the disc capacity'],
    facts: ['Red Book audio CD is 16-bit, 44.1 kHz, two channels (IEC 60908).', 'Convert the sample rate first (48 → 44.1 kHz), then reduce to 16-bit with dither as the LAST process; dither once, never before further processing.'],
    examples: ['A plant may ask for a DDP 2.0 fileset with a checksum (a code that shows the files arrived unchanged). Confirm with the plant.'],
  },
  {
    id: 'vinyl', name: 'Vinyl preparation',
    brief: 'Client: "A 12-inch, two sides, from the same masters as the CD."',
    confirm: ['Side lengths and running order per side (longer sides cut quieter)', 'The cutting engineer\'s preferences for peak level, low-frequency stereo content and sibilance', 'Whether to supply a separate, less limited vinyl pre-master', 'Lead-in, gaps and side breaks', 'Test pressing approval process'],
    facts: ['A vinyl cut is a physical process with its own limits: side length, groove excursion, high-frequency energy and out-of-phase bass all matter.', 'Inner-groove distortion: the last minutes of a side lose high-frequency fidelity, which affects running order.'],
    examples: ['A cutting engineer may ask for bass centered below a chosen frequency, such as one between 100 and 150 Hz. Ask which figure they want.'],
  },
  {
    id: 'broadcast', name: 'Broadcast or picture-related delivery',
    brief: 'Client: "The title track goes under a TV spot and into a short film."',
    confirm: ['The broadcaster\'s or post house\'s CURRENT loudness specification and the standard it cites', 'True-peak limit and measurement method they require', 'Channel layout (stereo, 5.1) and sample rate', 'File naming, timecode and slate requirements', 'Whether a dialogue-free or shortened edit is needed'],
    facts: ['There are published standards for broadcast loudness: EBU R128 in Europe, ATSC A/85 in the United States, both built on BS.1770.', 'EBU R128 specifies −23 LUFS integrated (±0.5 LU, ±1 for live) and −1 dBTP; ATSC A/85 specifies −24 LKFS (±2) and −2 dBTP. These are facts about those standards, not a target for music.', 'The broadcaster or post house (the studio that finishes the picture and sound) says which standard applies and any tolerance of its own. Read the number from THEIR current document.'],
    examples: ['A spec may state an integrated loudness and a true-peak maximum. Look for those two numbers in the document you are sent.'],
  },
  {
    id: 'alternates', name: 'Alternate versions',
    brief: 'Client: "Instrumental and clean versions for sync and radio."',
    confirm: ['Which versions are requested (instrumental, clean, TV mix, performance, radio edit)', 'That each alternate comes from the SAME approved mix session so levels and tone match', 'Naming convention that keeps versions unmistakable', 'Whether the alternates must match the main master\'s loudness', 'Metadata differences (titles, version tags)'],
    facts: ['Alternates are mastered with the same chain and settings so their tone and level match the main version.'],
    examples: ['A file name could be Artist_Title_Instrumental_24-48.wav. Use the client\'s or label\'s convention.'],
  },
];

export const RELEASE_SCENARIOS: readonly Scenario[] = [
  { id: 'd1', moduleId: 'release', prompt: 'The client wants CDs. The audio CD standard is…', options: ['24-bit, 48 kHz, stereo (the session format)', '16-bit, 44.1 kHz, stereo (Red Book)', 'Whatever the DAW exports by default'], correct: '16-bit, 44.1 kHz, stereo (Red Book)', explain: 'Red Book is a fixed standard. Convert the sample rate first (48 → 44.1 kHz), then reduce to 16-bit with dither as the LAST process — dither once, never before further processing.' },
  { id: 'd2', moduleId: 'release', prompt: 'How should a mastering engineer know a streaming service\'s loudness guidance?', options: ['From a number remembered from last year\'s delivery', 'By checking the destination\'s current published spec', 'From the limiter preset named after the service'], correct: 'By checking the destination\'s current published spec', explain: 'Check it for this delivery, today. Requirements change and differ by service and by client; verify the current spec rather than assume one universal setting.' },
  { id: 'd3', moduleId: 'release', prompt: 'A vinyl cut from the same files as the loud digital master is…', options: ['Always fine — the lathe takes whatever the file holds', 'Worth discussing with the cutting engineer first', 'Impossible — vinyl needs a separate mix from the start'], correct: 'Worth discussing with the cutting engineer first', explain: 'A less limited pre-master often cuts better. Vinyl has physical limits; the cutting engineer\'s requests decide what to supply.' },
  { id: 'd4', moduleId: 'release', prompt: 'EBU R128 and ATSC A/85 are…', options: ['Two limiter brands with different release curves', 'Published broadcast loudness standards built on BS.1770', 'Streaming services with their own normalization'], correct: 'Published broadcast loudness standards built on BS.1770', explain: 'They are used in different regions. The post house tells you which one applies and any tolerance of its own, and the numbers come from its document.' },
  { id: 'd5', moduleId: 'release', prompt: 'Metadata (titles, ISRC, version tags) is…', options: ['The distributor\'s problem, entered on their upload form', 'Part of the delivery — confirmed with the client and documented', 'Optional on a WAV, since the file plays without it'], correct: 'Part of the delivery — confirmed with the client and documented', explain: 'Documentation and metadata travel with the audio. A delivery without them is incomplete.' },
];

/* ── Module 8 — the fictional EP ─────────────────────────────────────────── */

export const PROJECT_BRIEF = {
  artist: 'Low Orbit (fictional)',
  title: 'Night Signal — EP',
  from: 'Client email (abridged)',
  lines: [
    'Four songs, all mixed by the same engineer in the same room. We want them to feel like one record.',
    'Releasing digitally through our distributor first; CDs for the tour a month later. A vinyl pressing is "maybe".',
    'We like the drive of the references we sent, but the quiet song ("Tide Table") must stay quiet — it is the heart of the record.',
    'Track 3 ("Static Bloom") has a vocal the singer thinks is buried in the last chorus.',
    'Please also deliver instrumentals of everything for sync.',
  ],
};

export type ProjectTrack = { id: string; title: string; seconds: number; lufsEstimate: number; truePeakDb: number; note: string; issue: Scenario };

/** Mix-file notes with a triage question on each — the Module 8 problem sort. */
export const PROJECT_TRACKS: readonly ProjectTrack[] = [
  {
    id: 'p1', title: 'Night Signal', seconds: 232, lufsEstimate: -12.6, truePeakDb: -0.4, note: 'Dense, bright, confident. Peaks close to full scale.',
    issue: { id: 'e1', moduleId: 'project', prompt: '"Night Signal" peaks at −0.4 dBTP with a limiter on the mixer\'s bus, and the brief says "we like the drive of the references". What is the next step?', options: TRIAGE_OPTIONS, correct: 'Ask the client first', explain: 'You need two things first: an export from the mixing engineer with the bus limiter off, and an answer from the client about what "drive" means to them. Get both before you process anything.' },
  },
  {
    id: 'p2', title: 'Tide Table', seconds: 301, lufsEstimate: -19.8, truePeakDb: -6.1, note: 'Piano and voice, wide dynamics, lots of headroom. The client wants it to stay quiet.',
    issue: { id: 'e2', moduleId: 'project', prompt: '"Tide Table" measures about 7 LU quieter than "Night Signal" and is the quietest of the four. The client says it must stay quiet. Where is that handled?', options: TRIAGE_OPTIONS, correct: 'Mastering adjustment', explain: 'This is a mastering decision: keep the song quieter, and set the gaps around it on purpose. Levels and track order are set at mastering WITH the client, so a deliberately quiet song stays quiet.' },
  },
  {
    id: 'p3', title: 'Static Bloom', seconds: 214, lufsEstimate: -13.9, truePeakDb: -1.2, note: 'Good tone, good level. The vocal sits low in the final chorus only.',
    issue: { id: 'e3', moduleId: 'project', prompt: '"Static Bloom": the singer wants the last-chorus vocal up. Which path?', options: TRIAGE_OPTIONS, correct: 'Mix revision', explain: 'On a stereo master, you cannot raise just the vocal in just one chorus. The mixing engineer can, in minutes.' },
  },
  {
    id: 'p4', title: 'Harbor Lights', seconds: 258, lufsEstimate: -15.1, truePeakDb: -2.0, note: 'Slightly dull and narrow next to the other three; otherwise balanced.',
    issue: { id: 'e4', moduleId: 'project', prompt: '"Harbor Lights" sounds dull and a little narrow next to its neighbors. Which path?', options: TRIAGE_OPTIONS, correct: 'Mastering adjustment', explain: 'Matching the overall tone and width of the tracks in a set is a mastering job. Do it gently, with a mono check and a bypass comparison at matched level.' },
  },
];

/** Listening checks and tools for the EP — a multi-select with a key. */
export const PROJECT_CHECKS: readonly { id: string; label: string; needed: boolean; why: string }[] = [
  { id: 'c1', label: 'Listen to all four in the delivered order before touching anything', needed: true, why: 'The workflow starts with listening. Take notes before you process anything.' },
  { id: 'c2', label: 'Match playback level before every A/B', needed: true, why: 'Every tonal and dynamic decision is judged at matched level.' },
  { id: 'c3', label: 'Check "Harbor Lights" in mono before and after widening', needed: true, why: 'Widening can leave parts of the song weak or missing on a phone speaker. A mono check lets you catch that before a listener does.' },
  { id: 'c4', label: 'Set every track, including "Tide Table", to the same integrated loudness number', needed: false, why: 'The client asked for "Tide Table" to stay quiet. Consistency does not mean giving every song the same number.' },
  { id: 'c5', label: 'Play the sequence on headphones and small speakers to check translation', needed: true, why: 'Make the decisions in the room first, then check how they translate.' },
  { id: 'c6', label: 'Add a limiter to "Tide Table" so it competes with the other three', needed: false, why: 'That erases the one thing the client asked you to keep.' },
  { id: 'c7', label: 'Ask for a mix of "Night Signal" with the bus limiter off', needed: true, why: 'You cannot shape dynamics that were already removed.' },
  { id: 'c8', label: 'Confirm the distributor\'s and plant\'s current specs before exporting', needed: true, why: 'Requirements are read from the current document, never assumed.' },
];

/** `short` is the bezel / dock name: ≤ 12 characters so the ORDER cell never
 *  crops (a cropped readout drops its label, never its number — and a
 *  cropped NAME has no number to keep). */
/*  ONE NAME PER ORDER (MA-02, owner 2026-11-15: "build waves 1 thru 3", D62):
 *  `label` (the tray and the card title) is `short` (the dock key and the
 *  ORDER readout) in sentence case; the plain sentence the old label was now
 *  opens `why`, so its meaning still shows in the tray and the card. */
export const PROJECT_SEQUENCES: readonly { id: string; label: string; short: string; order: readonly string[]; why: string }[] = [
  { id: 's1', label: 'Opener→quiet', short: 'OPENER→QUIET', order: ['p1', 'p4', 'p3', 'p2'], why: 'Opener first, quiet song last. The EP opens strong and ends on "Tide Table", the heart of the record. The drop in loudness into it is deliberate.' },
  { id: 's2', label: 'Quiet mid', short: 'QUIET MID', order: ['p1', 'p2', 'p3', 'p4'], why: 'Quiet song in the middle. Listeners get a rest, then the level comes back up. The step DOWN and the step UP both need gaps that feel intended.' },
  { id: 's3', label: 'Build up', short: 'BUILD UP', order: ['p4', 'p3', 'p2', 'p1'], why: 'Loudest song last. Ends on "Night Signal": a strong finish, but the first song is the one listeners hear most. Discuss with the client.' },
];

export const PROJECT_QC: readonly { id: string; label: string }[] = [
  { id: 'q1', label: 'Reopened and played every exported file through — top, tail and the whole program' },
  { id: 'q2', label: 'Fades and gaps match the approved sequence' },
  { id: 'q3', label: 'Channel count, sample rate and bit depth match each destination\'s current spec' },
  { id: 'q4', label: 'File names follow the agreed convention; versions are unmistakable' },
  { id: 'q5', label: 'Metadata / ISRC / CD-Text entered where required' },
  { id: 'q6', label: 'Peak, true peak and loudness measured against the requested limits and written down' },
  { id: 'q7', label: 'Instrumentals checked against their vocal versions (same length, same level)' },
  { id: 'q8', label: 'No clicks, dropouts, DC offset or polarity/channel swap' },
  { id: 'q9', label: 'Delivery note written: what was sent, where, and the measured numbers' },
];

/* ── key terms (Review steps) ────────────────────────────────────────────── */

export const KEY_TERMS: Record<MasteringModuleId, readonly { term: string; def: string }[]> = {
  what: [
    { term: 'Mastering', def: 'The final listening, decision-making and delivery stage before distribution.' },
    { term: 'Stereo master', def: 'The two-channel program that mastering works on, with no independent control of the elements inside it.' },
    { term: 'Mix revision', def: 'A change made back in the mix session because mastering cannot make it without changing other sounds too.' },
  ],
  roles: [
    { term: 'Translation', def: 'How a master holds up across playback systems and rooms.' },
    { term: 'Stems', def: 'Sub-mixes (drums, vocals…) that give mastering some separate control — by agreement, not by default.' },
  ],
  room: [
    { term: 'Room modes', def: 'Resonances set by room dimensions; they color the bass at the listening position.' },
    { term: 'Monitor controller', def: 'The volume control and source switch between the converter and the amplifiers.' },
    { term: 'Listening fatigue', def: 'Tired ears that make your judgment drift after long or loud listening. Manage it with moderate, consistent monitoring and breaks.' },
  ],
  tools: [
    { term: 'Tilt EQ', def: 'One control that leans the whole spectrum brighter or warmer.' },
    { term: 'Limiter', def: 'A dynamics tool that holds peaks under a ceiling.' },
    { term: 'Mono compatibility', def: 'How well the mix holds up when left and right are summed into one channel. Check it whenever you change the width.' },
  ],
  workflow: [
    { term: 'Matched-level comparison', def: 'A/B at equal loudness so "louder" is never mistaken for "better".' },
    { term: 'Sequencing', def: 'Order, gaps, crossfades and fades of a release.' },
    { term: 'QC', def: 'Quality control: reopening and listening to the exported files themselves.' },
  ],
  loudness: [
    { term: 'Sample peak (dBFS)', def: 'The largest sample value, positive or negative.' },
    { term: 'True peak (dBTP)', def: 'The estimated peak of the reconstructed waveform between samples.' },
    { term: 'Integrated loudness (LUFS)', def: 'Gated, K-weighted average loudness of the whole program (ITU-R BS.1770).' },
    { term: 'PLR', def: 'Peak-to-loudness ratio — one plain measure of how far the peaks sit above the average loudness.' },
  ],
  release: [
    { term: 'Red Book', def: 'The audio CD standard: 16-bit, 44.1 kHz, stereo.' },
    { term: 'DDP', def: 'A common fileset format pressing plants accept for CD masters — confirm with the plant.' },
    { term: 'Dither', def: 'Low-level noise added when reducing bit depth, so that cutting off the extra bits does not cause distortion.' },
  ],
  project: [
    { term: 'Delivery note', def: 'The written record of what was delivered, where, and the measured numbers.' },
    { term: 'Alternate version', def: 'Instrumental, clean, performance or edit — from the same session, mastered identically.' },
  ],
};

/** Every scenario in the lab, for the answer-key test and the module tally. */
export const ALL_SCENARIOS: readonly Scenario[] = [
  ...TRIAGE_SCENARIOS, ...ROLE_SCENARIOS, ...ROOM_SCENARIOS, ...TOOL_SCENARIOS, ...WORKFLOW_SCENARIOS, ...LOUDNESS_SCENARIOS, ...RELEASE_SCENARIOS,
  ...PROJECT_TRACKS.map((t) => t.issue),
];

export const scenariosForModule = (id: MasteringModuleId): readonly Scenario[] => ALL_SCENARIOS.filter((s) => s.moduleId === id);
