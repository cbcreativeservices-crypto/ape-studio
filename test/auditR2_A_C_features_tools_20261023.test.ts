// Round-2 audit fix pass, group C_features_tools (2026-10-23): pins every text fix
// (new wording present, old wording gone) plus the ruling-driven wording rules.
// wording updated 2026-12-24, text audit
// wording updated 2026-12-25, owner "Approve all"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const read = (p: string) => readFileSync(join(import.meta.dirname, '..', p), 'utf8').replace(/\r\n/g, '\n');

const CASES: { id: string; file: string; now: string; gone: string | null }[] = [
  {"id": "R000042", "file": "src/features/lab/guidedLessons/content.ts", "now": "RT60 is a time. It is how long the sound takes to get 60 dB quieter.", "gone": "RT60 is WHERE it crosses −60 dB (a time, not an amount)."},
  {"id": "R000076", "file": "src/features/lab/guidedLessons/content.ts", "now": "At 50% EVEN it does the opposite: the notches get shallower, while the frequencies between them build up", "gone": "'deepens the notches. Evenly-spaced"},
  {"id": "R000110", "file": "src/features/lab/guidedLessons/content.ts", "now": "RES lifts the peaks between the dips, and the dips actually get shallower.", "gone": "definition: 'Sharpens and deepens the notches.' }"},
  {"id": "R000156", "file": "src/features/lab/guidedLessons/content.ts", "now": "HOLD or hysteresis stops it; a slower RLS only makes the gate close more gently.", "gone": "definition: 'Minimum open time after the signal drops below threshold, before release — the primary anti-chatter control.' }"},
  // owner 2026-11-15: "build waves 1 thru 3" (D62 adoption plan, item LIM-06): the limiter's off-screen controls are one
  // "On real limiters (for later)" row; its attack/lookahead line is the new wording here.
  {"id": "R000191", "file": "src/features/lab/guidedLessons/content.ts", "now": "Lookahead and a short attack catch a sharp peak in time.", "gone": "definition: 'A hair of attack lets transient \"punch\" through before catching it.'"},
  {"id": "R000209", "file": "src/features/lab/guidedLessons/content.ts", "now": "so out ≤ CEILING, as long as the lookahead covers the attack.", "gone": "Ceiling is a hard cap: out ≤ ceiling always.'"},
  {"id": "R000264", "file": "src/features/lab/guidedLessons/content.ts", "now": "ANALYTIC MODEL shows the recipe you’re editing, worked out exactly from the math. REAL SIGNAL listens through the mic", "gone": "ANALYTIC = drawn from the model; REAL = your live mic."},
  {"id": "R000292", "file": "src/features/lab/guidedLessons/content.ts", "now": "adding one pair of sidebands at fc ± fm; at slow rates you hear it as tremolo.", "gone": "'amplitude (tremolo).',"},
  {"id": "R000301", "file": "src/features/lab/guidedLessons/content.ts", "now": "Whole-number fm:fc ratios sound brassy or organ-like; other ratios sound like bells.", "gone": "creating sidebands at fc ± n·fm (Bessel amplitudes). Rich, bell-like; when the modulator is a whole-number multiple of the carrier, pitch stays at the carrier.'"},
  {"id": "R000304", "file": "src/features/lab/guidedLessons/content.ts", "now": "FM wobbles the carrier’s frequency and adds many sideband pairs at fc ± n·fm. AM moves its level and adds one pair at fc ± fm.", "gone": "'Confusing FM and AM — FM modulates frequency → sidebands at fc ± n·fm (rich/bell-like); AM modulates amplitude → fc ± fm (tremolo).',"},
  {"id": "R000413", "file": "src/features/lab/guidedLessons/content.ts", "now": "With RATIO on a whole number, the note you hear stays at FC.", "gone": "the perceived pitch anchor (for harmonic ratios).'"},
  {"id": "R000421", "file": "src/features/lab/guidedLessons/content.ts", "now": "Only whole numbers, and simple fractions like 0.5 or 3.5, keep the sidebands on a harmonic series. Other ratios scatter them, and the ear loses the pitch.", "gone": "'Using a non-integer ratio and wondering why the pitch is unclear — inharmonic sidebands don’t form a harmonic series, so the ear loses the fundamental (that IS"},
  {"id": "R000444", "file": "src/features/lab/guidedLessons/content.ts", "now": "the noise is easy to place and the low tone is vague.", "gone": "the noise images sharply, the low sine barely moves — cue strength is frequency-dependent.'"},
  {"id": "R000503", "file": "src/features/lab/guidedLessons/content.ts", "now": "not the pitch. But with only H2 up, you hear a pitch one octave higher.", "gone": "Pitch never moves; only the character (timbre) changes.'"},
  {"id": "R000605", "file": "src/features/lab/guidedLessons/content.ts", "now": "only a qualified technician, who drains and checks them, should work inside.", "gone": "'Opening a tube amp chassis casually — filter capacitors hold hundreds of volts long after power-down.',"},
  {"id": "R000658", "file": "src/features/lab/guidedLessons/content.ts", "now": "aim for peaks around −18 to −10 dBFS. The signal stays well above the noise floor", "gone": "'Track with peaks around −18 to −10 dBFS: converter noise"},
  {"id": "R049542", "file": "src/features/lab/guidedLessons/content.ts", "now": "then bell-like circumferential modes appear,", "gone": "then bell-like radial modes appear (the same J_n cos nθ family"},
  {"id": "R001630", "file": "src/features/lab/guidedLessons/toolHelp.tsx", "now": "The generator can’t know your volume setting, so it won’t let LEVEL go above −12 dBFS until you confirm.", "gone": "Kept well below 0 dBFS by default so nothing clips; a hard cap protects your ears and the speaker.'"},
  {"id": "R055087", "file": "src/features/lab/guidedLessons/toolHelp.tsx", "now": "Judge the true low end on full-range speakers, or on headphones with the volume turned down first.", "gone": "small drivers can’t reproduce it and distort or over-excurse; use headphones for true low end.',"},
  {"id": "R001652", "file": "src/features/lab/guidedLessons/toolHelp.tsx", "now": "Play pink noise through the speaker and look for an overall tilt toward the lows or the highs. Pink noise alone reads even across 1/3-octave bands, so any tilt or bump comes from the speaker, the room or the phone’s mic.", "gone": "'Feed pink noise and look for the overall tilt — a well-balanced system reads roughly even across bands with pink noise.',"},
  {"id": "R057647", "file": "src/features/lab/guidedLessons/toolHelp.tsx", "now": "The colors never rescale to it: 0 dB (full scale) stays at the top, so older columns keep their color.", "gone": "definition: 'The loudest level seen — the top of the current color mapping, so colors stay meaningful as levels change.' }"},
  {"id": "R001780", "file": "src/features/lab/guidedLessons/toolHelp.tsx", "now": "Pink noise reads about even across the columns, so any tilt or bump comes from the speaker, the room or the phone mic.", "gone": "'Play pink noise: the 1/3-octave columns should read roughly even, the detector should flag PINK-NOISE CHARACTER, and the average trace shows your system’s tilt"},
  {"id": "R001039", "file": "src/data/labRequirements.ts", "now": "why: 'Oscillator, filter and amplifier, shaped by an LFO and an envelope, is the plan behind most synthesizers.'", "gone": "why: 'Oscillator, filter, amplifier, LFO and envelope is the signal flow behind most synthesisers.'"},
  {"id": "R001056", "file": "src/data/labRequirements.ts", "now": "why: 'Chorus is a modulated delay, which means the delay time keeps changing. You hear it as a shimmer more than as a sweeping notch.'", "gone": "why: 'Chorus is a modulated delay — the first of the three sweeping-notch effects.'"},
  {"id": "R001057", "file": "src/data/labRequirements.ts", "now": "why: 'Like chorus, flanging uses a delay that keeps changing, but the delay is shorter and the sound is clearly different.'", "gone": "and it sounds nothing like chorus.'"},
  {"id": "R013548", "file": "src/features/amp/ampContent.ts", "now": "evidence: 'Flat tops sitting at the rail lines (a real output stage stops a volt or two short of them). The supply ran out of volts.'", "gone": "evidence: 'Flat tops sitting EXACTLY on the rail lines. The supply ran out of volts.'"},
  {"id": "R013581", "file": "src/features/amp/ampContent.ts", "now": "TUBE: 'A tube stage can also be single-ended Class A, but tubes need high voltages that are not safe on a student bench. A low-voltage transistor stage shows th", "gone": "TUBE: 'A tube stage can also be single-ended — but the brief asks for the transistor circuit that students can build safely at low voltage.'"},
  {"id": "R005187", "file": "src/features/amp/ampContent.ts", "now": "correction: 'Twice the power is about +3 dB — a small but clearly audible step, and far from “twice as loud.”'", "gone": "correction: 'Twice the power is about +3 dB — a small but noticeable step, but far from “twice as loud.”'"},
  {"id": "R005187", "file": "src/features/amp/ampContent.ts", "now": "explain: 'ΔdB = 10·log10(200/100) ≈ +3 dB. Small but clearly audible, and worthwhile — but a long way from double loudness,", "gone": "explain: 'ΔdB = 10·log10(200/100) ≈ +3 dB. Audible, worthwhile — but a long way from double loudness,"},
  {"id": "R005187", "file": "src/features/lab/understandingChecks.ts", "now": "'10 × log₁₀(200 ÷ 100) ≈ 3 dB — small but clearly audible, yet far from twice as loud,", "gone": "'10 × log₁₀(200 ÷ 100) ≈ 3 dB — clearly audible, but far from twice as loud,"},
  {"id": "R000110", "file": "src/features/lab/understandingChecks.ts", "now": "'Sharpens the peaks between the notches, so the sweep rings',", "gone": "'Sharpens and deepens the notches',"},
  {"id": "R000110", "file": "src/features/lab/understandingChecks.ts", "now": "correct: 'Sharpens the peaks between the notches, so the sweep rings',", "gone": "correct: 'Sharpens and deepens the notches',"},
  {"id": "R055087", "file": "src/features/audio/speakerSafety.ts", "now": "`A high-pass filter (${SPEAKER_HPF_HZ} Hz, −12 dB/oct) turns down the low frequencies to protect the phone speaker. ` +", "gone": "`Low frequencies are high-passed (${SPEAKER_HPF_HZ} Hz, −12 dB/oct) to protect the phone speaker — ` +"},
  {"id": "R055087", "file": "src/features/audio/speakerSafety.ts", "now": "* That one says \"use headphones with the volume turned down first\" — sound advice for HEARING", "gone": "* That one says \"use headphones for the full low end\" — sound advice for HEARING"},
  {"id": "R049536", "file": "src/features/cymatics/membrane.ts", "now": "radial: 'CIRCUMFERENTIAL MODES — BELL-LIKE CONE MODES',", "gone": "radial: 'RADIAL MODES — BELL-LIKE CONE MODES',"},
  {"id": "R049542", "file": "src/features/cymatics/membrane.ts", "now": "why = 'Circumferential (bell-like) modes: the cone rim splits", "gone": "why = 'Radial (bell-like) modes: the cone rim splits"},
  // owner 2026-11-21: American English in learner text ("twice the mains" -> "twice the line frequency")
  {"id": "R042591", "file": "src/features/ear/modules/defects.ts", "now": "truth: 'Ground-loop buzz (emulation) — this drill uses power-supply buzz at twice the line frequency (100/120 Hz) with even harmonics, so you can tell it from hum. Real loops ", "gone": "truth: 'Ground-loop buzz (emulation) — this drill doubles the mains tone and stacks even harmonics; real loops vary.',"},
  {"id": "R042606", "file": "src/features/ear/modules/defects.ts", "now": "First, is it steady (hum, buzz, hiss) or one-off (click, pop, dropout)?", "gone": "Steady (hum, buzz, hiss) or impulsive (click, pop, dropout)?"},
  {"id": "R058285", "file": "src/features/ear/modules/tone.ts", "now": "playbackNote: 'You can still tell most of these sounds apart on small speakers, but brown noise loses its rumble there. Headphones at a low volume help.',", "gone": "playbackNote: 'Spectral slopes survive even small speakers.',"},
  {"id": "R055013", "file": "src/features/envelope/envelopeModel.ts", "now": "notice: 'Notice the sound sits near its peak almost the whole time: that is why a peak meter and an average meter read close together on a trumpet note. On a drum hit they read far apart.'", "gone": "notice: 'Notice the sound sits near its peak almost the whole time: that is why peak and average meters nearly agree.',"},
  {"id": "R046280", "file": "src/features/production/postprod/stage2.data.ts", "now": "renaming, editing or processing a file in place. That ruins the originals, and they are the one thing in post that cannot be made again.\",", "gone": "renaming, editing or processing a file in place. That is the one mistake in post-production that cannot be undone.\","},
  {"id": "R049689", "file": "src/features/production/postprod/stage3.data.ts", "now": "The remote guest's file was never checked at the tail at all. It is at a different sample rate: left unconverted, it plays at the wrong speed and pitch, so it i", "gone": "The remote guest's file was never checked at the tail at all, and it is at a different sample rate. Dropped in unconverted, it plays at the wrong speed and pitc"},
  {"id": "R037651", "file": "src/features/production/postprod/stage5.data.ts", "now": "help: \"The same four-second atmosphere looping for ten minutes is heard as a loop within a few passes, and cannot be unheard after that.\",", "gone": "help: \"The same four-second atmosphere looping for ten minutes becomes audible as a loop somewhere around the third pass, and cannot be unheard after that.\","},
  {"id": "R022060", "file": "src/features/production/postprod/stage6.data.ts", "now": "debrief: \"The client was right, and the balance was never the problem. There were three structural faults, and none of them sounded like a fault in the full mix. First, a whole group ", "gone": "debrief: \"The client was right and the balance was never the problem. Three structural faults, none of which makes a sound: a whole group of instruments that ne"},
  {"id": "R035428", "file": "src/features/production/postprod/stage7.data.ts", "now": "and then set the level to the target with plain gain and check the true peak again.", "gone": "and then set the level with plain gain, downward, which costs nothing."},
  {"id": "R048077", "file": "src/features/production/postprod/stage8.data.ts", "now": "debrief: \"The client found two faults, and there were many more.", "gone": "debrief: \"The client found two faults and there were nine."},
  {"id": "R060001", "file": "src/features/production/preprod/logic2.ts", "now": "label: 'Every condenser and active ribbon in this list has phantom on, and no line, playback or passive ribbon row has it on',", "gone": "label: 'Every condenser has phantom on, and no line or playback row has it on',"},
  {"id": "R060162", "file": "src/features/production/preprod/stage1.data.ts", "now": "detail: \"Livestream is selected as a destination, but no livestream feed is among the included services.", "gone": "detail: \"Livestream is selected as a destination, but neither a livestream feed nor a live recording is among the included services."},
  {"id": "R034183", "file": "src/features/production/preprod/stage3.data.ts", "now": "label: \"Qualified rigger\",", "gone": "label: \"Certified rigger\","},
  {"id": "R054246", "file": "src/features/production/preprod/stage4.data.ts", "now": "fixHint: \"Work out the space the session needs from the channel count, sample rate, bit depth and hours. The backup needs the same space again, so check that ea", "gone": "fixHint: \"Work out the space the session needs from the channel count, sample rate, bit depth and hours, double it for the backup, and compare with the drives y"},
  {"id": "R054266", "file": "src/features/production/preprod/stage4.data.ts", "now": "The channel shortage was the problem most likely to cost money to fix. You would likely have found it at load-in, with no time left to rent more.", "gone": "The channel shortage was the problem most likely to cost money to fix, and, like a missing line check, it was one you would likely have found with the audience "},
  {"id": "R046499", "file": "src/features/production/preprod/stage5.data.ts", "now": "fixHint: \"Set phantom on for the condensers, active ribbons and other active devices that need it (a tube condenser has its own supply). Leave it off for line a", "gone": "fixHint: \"Set phantom on for condensers, active ribbons and other active devices that need it, off for line and playback sources, and check each ribbon's requir"},
  {"id": "R046536", "file": "src/features/production/preprod/stage5.data.ts", "now": "prompt: \"A five-piece band with a lead singer has sent a stage plot. Someone in a hurry drafted a first input list from it. The console and recorder have sixtee", "gone": "prompt: \"A five-piece band with a lead vocalist has sent a stage plot, and a first input list has been drafted from it by someone in a hurry. The console and re"},
  {"id": "R060209", "file": "src/features/production/preprod/stage6.data.ts", "now": "signed off by the qualified rigger and the licensed electrician", "gone": "signed off by the certified rigger and the licensed electrician"},
  {"id": "R060216", "file": "src/features/production/preprod/stage6.data.ts", "now": "Approved means the qualified rigger named in stage 3", "gone": "Approved means the certified rigger named in stage 3"},
  {"id": "R060312", "file": "src/features/production/preprod/stage6.data.ts", "now": "Until the qualified rigger has inspected it", "gone": "Until the certified rigger has inspected it"},
  {"id": "R060313", "file": "src/features/production/preprod/stage6.data.ts", "now": "Have the qualified rigger named in stage 3", "gone": "Have the certified rigger named in stage 3"},
  {"id": "R027880", "file": "src/features/soundsystems/configs.ts", "now": "changes: 'Level is restored at the back without raising the front; set the delay time to match the distance, plus those few milliseconds, and the two arrivals fuse into one.'", "gone": "changes: 'Level is restored at the back without raising the front; set the delay to the distance and the two arrivals fuse into one.',"},
  // Lab fix round 2026-11-14 phase 2 (F2), owner: "Begin fixing all bugs found and do obvious (my decision
  // is not required) fixes as you suggestted in the report." — the right option no longer carries its own
  // explanation ("— a polarity flip"), so it is not the one long line; the audit's "signal cable to one
  // powered top" is kept.
  {"id": "R009992", "file": "src/features/soundsystems/faults.ts", "now": "options: ['The signal cable to one powered top has pins 2 and 3 swapped',", "gone": "options: ['One loudspeaker cable has pins 2 and 3 reversed — a polarity flip',"},
  {"id": "R042236", "file": "src/features/soundsystems/loads.ts", "now": "Pushed for the cabinet’s full level, it will clip — and hard clipping adds heat and harsh highs that can kill high-frequency drivers.", "gone": "It will reach level only by clipping — and a clipped amplifier is the usual killer of high-frequency drivers."},
  {"id": "R013641", "file": "src/features/speech/speechModel.ts", "now": "role: 'The edge that air is forced past for S and Z, the brightest of the hissing sounds called sibilants.", "gone": "role: 'The edge that air is forced past for S and Z (the sibilants);"},
  {"id": "R038653", "file": "src/features/startHere/startHereContent.ts", "now": "job: 'A speaker converts an audio signal back into sound. The speaker in this path is a powered speaker: its amplifier is built in, so the mixer can feed it dir", "gone": "job: 'A speaker converts an audio signal back into sound. Many speakers have the amplifier that powers them built in; others are driven by a separate amplifier."},
  {"id": "R038827", "file": "src/features/startHere/startHereContent.ts", "now": "'A rule of thumb technicians use: the NIOSH recommended exposure limit is 85 dBA for 8 hours, halving the time for every 3 dB above that. The US legal limit (OSHA) is 90 dBA for 8 hours, halving the time ", "gone": "'A rule of thumb technicians use: 85 dBA for 8 hours is a common workplace limit, and every 3 dB louder halves the safe time (the NIOSH guideline). Measure with"},
  {"id": "R049143", "file": "src/features/startHere/startHereGlossary.ts", "now": "That is not the same as the numbers on the meter. One reason is that your ears are more sensitive to some frequencies than others.", "gone": "That is not the same as the numbers on the meter. This is because your ears are more sensitive to some frequencies than others."},
  {"id": "R010532", "file": "src/features/tools/learn/concepts.ts", "now": "and checking that pink noise reads flat on the 1/3-octave bands are all legitimate", "gone": "and checking that pink noise reads flat are all legitimate"},
  {"id": "R010532", "file": "src/features/tools/learn/concepts.ts", "now": "A flat 1/3-octave RTA with pink noise is a useful sanity check,", "gone": "A flat RTA with pink noise is a useful sanity check,"},
  {"id": "R057614", "file": "src/features/tools/learn/rta.ts", "now": "The bands are fractional octaves (from broad groups and whole octaves down to 1/6 octave) on a logarithmic", "gone": "The bands are fractional octaves (1/1 or 1/3 octave) on a logarithmic"},
  {"id": "R057647", "file": "src/features/tools/learn/spectrogram.ts", "now": "With the top of the scale fixed, the same signal can look bright on a 90 dB scale and dim on a 40 dB scale without anything about the sound changing.", "gone": "The same signal can look intense on a 40 dB scale and faint on a 90 dB scale without anything about the sound changing."},
  {"id": "R057654", "file": "src/features/tools/learn/spectrogram.ts", "now": "so the same sound can look bright on a wide scale and dim on a narrow one. To judge actual level you need the scale settings — or an SPL meter, which measures s", "gone": "so the same sound can look intense on a narrow scale and faint on a wide one. To judge actual level you need the scale settings — or an SPL tool, which measures"},
  {"id": "R048235", "file": "src/features/tools/learn/spl.ts", "now": "while a steady sine keeps the two only about 3 dB apart.", "gone": "and a steady sine tone can do the opposite."},
  {"id": "R038827", "file": "src/features/tools/learn/spl.ts", "now": "The NIOSH recommended exposure limit is 85 dBA for 8 hours, halving the time for every 3 dB above that; the US legal limit (OSHA) is 90 dBA for 8 hours, halving the time for every 5 dB above that.", "gone": "Occupational limits treat 85 dB(A) over an eight-hour day as the action level, with safe time roughly halving for every few dB above it."},
  {"id": "R048287", "file": "src/screens/tools/ExposureMonitorScreen.tsx", "now": "To set the reference: play steady pink noise through your MONITORS", "gone": "To set the reference: play a steady tone through your MONITORS"},
  {"id": "R057789", "file": "src/screens/tools/Rt60Screen.tsx", "now": "'Clap hard, pop a balloon held at arm’s length and away from anyone’s ears, or use a clapper — one loud, SHORT sound.", "gone": "'Clap hard, pop a balloon, or use a clapper — one loud, SHORT sound."},
  {"id": "R020841", "file": "src/screens/tools/SignalGenScreen.tsx", "now": "blurb: 'Pink’s mirror: energy RISING 3 dB per octave.", "gone": "blurb: 'Pink’s mirror: energy RISING per octave."},
  {"id": "R020848", "file": "src/screens/tools/SignalGenScreen.tsx", "now": "'Loud tones at any frequency can damage hearing, and high tones can also harm tweeters. Keep levels low and exposure short.',", "gone": "'High frequencies can damage hearing — keep levels low and exposure short.',"},
  {"id": "R020850", "file": "src/screens/tools/SignalGenScreen.tsx", "now": "'Before you connect the output to a power amplifier, check the gain in between. Start with the amplifier turned down.',", "gone": "'Never connect the output directly to a power amplifier without understanding the gain structure in between.',"},
  {"id": "R057833", "file": "src/screens/tools/Spl3dGauge.tsx", "now": "dB SPL (EST) · 5s AVG", "gone": "dB SPL · 5s AVG"},
  {"id": "R048317", "file": "src/screens/tools/SplMeterScreen.tsx", "now": "85–90, ORANGE 90–96 and RED from 96. Hearing risk starts near 85 over a full day:", "gone": "85–90, ORANGE 90–96 and RED from 96. Hearing risk starts near 85 over a full day,"},
  // owner 2026-11-21: American English in learner text ("mains hum" -> "AC hum", "twice the mains" -> "twice the line frequency")
  {"id": "R057929", "file": "src/screens/tools/toolsData.ts", "now": "'Likely signal conditions — AC hum (50 or 60 Hz family), supply buzz at twice the line frequency (100 or 120 Hz), pink-noise character,", "gone": "'Likely signal conditions — mains hum family, 120 Hz harmonics, pink-noise character,"},
  {"id": "R057481", "file": "src/components/tooldemos/RtaDemo.tsx", "now": "'came from the system, the room, or the mic position, as long as the source is clean. White noise ' +", "gone": "'came from the system, the room, or the mic position, never the source. White noise ' +"},
  {"id": "R052230", "file": "src/components/tooldemos/SplDemo.tsx", "now": ">85 dBA · ACTION LEVEL</Text>", "gone": ">85 dB SPL · ACTION</Text>"},
  {"id": "R038827", "file": "src/components/tooldemos/SplDemo.tsx", "now": "note: 'Exposure is a dose — level × time. 85 dBA (the NIOSH recommended exposure limit and the OSHA action level) is an 8-hour average,", "gone": "note: 'Exposure is a dose — level × time. The 85 dBA action level is an 8-hour average,"},
];

for (const c of CASES) {
  test(`${c.id}: new wording present, old wording gone (${c.file})`, () => {
    const src = read(c.file);
    assert.ok(src.includes(c.now), `${c.id}: expected new wording in ${c.file}: ${c.now}`);
    if (c.gone) assert.ok(!src.includes(c.gone), `${c.id}: old wording still in ${c.file}: ${c.gone}`);
  });
}

test('ruling 1: no 85 dBA "workplace limit" / unnamed rule left in this group hearing lines', () => {
  const start = read('src/features/startHere/startHereContent.ts');
  assert.ok(!/common workplace limit/.test(start));
  assert.ok(/NIOSH recommended exposure limit is 85 dBA for 8 hours/.test(start) && /OSHA\) is 90 dBA for 8 hours, halving the time for every 5 dB above that/.test(start));
  const spl = read('src/features/tools/learn/spl.ts');
  assert.ok(/NIOSH recommended exposure limit is 85 dBA/.test(spl) && /OSHA\) is 90 dBA/.test(spl));
  const meter = read('src/screens/tools/SplMeterScreen.tsx');
  assert.ok(/NIOSH recommended exposure limit is 85 dBA/.test(meter) && /OSHA\) is 90 dBA/.test(meter));
});

test('R055087: the low-frequency advisory no longer sends people to headphones without a volume caution', () => {
  const s = read('src/features/audio/speakerSafety.ts');
  assert.ok(s.includes('use headphones with the volume turned down first'));
  assert.ok(!/use headphones for the full low end\. Toggle/.test(s));
  const help = read('src/features/lab/guidedLessons/toolHelp.tsx');
  assert.ok(!help.includes('use headphones for true low end'));
});

test('R7: no certified rigger left in the pre-production stages this group owns', () => {
  for (const f of ['src/features/production/preprod/stage6.data.ts']) assert.ok(!/certified rigger/i.test(read(f)), f);
  assert.ok(!read('src/features/production/preprod/stage3.data.ts').includes('label: "Certified rigger"'));
});

test('labRequirements edits are mirrored in the generated seed SQL', () => {
  const sql = read('docs/APE_LAB_CERT_REQUIREMENTS_SEED_2026_10_13.sql');
  assert.ok(sql.includes('You hear it as a shimmer more than as a sweeping notch.'));
  assert.ok(sql.includes('Like chorus, flanging uses a delay that keeps changing, but the delay is shorter and the sound is clearly different.'));
  assert.ok(sql.includes('shaped by an LFO and an envelope'));
  assert.ok(!sql.includes('sounds nothing like chorus'));
});
