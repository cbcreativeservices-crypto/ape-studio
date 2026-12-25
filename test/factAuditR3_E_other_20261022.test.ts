// Fact-audit Round 3 (group E_other, 2026-10-22): pins the hedged / corrected wording
// from Computer B's fact-check return and checks the over-absolute claims are gone.
// wording updated 2026-12-24, text audit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const read = (p: string) => readFileSync(join(import.meta.dirname, '..', p), 'utf8').replace(/\r\n/g, '\n');

const CASES: { id: string; file: string; now: string; gone: string }[] = [
  { id: 'F087939', file: 'src/components/tooldemos/SignalGenDemo.tsx', now: 'So output opens at a lower −20 dBFS and is capped at −12 dBFS. How loud that is still depends on the gain after it.', gone: 'So output opens at a safe −20 dBFS and is capped at −12 dBFS.' },
  { id: 'F087956', file: 'src/components/tooldemos/SpectrogramDemo.tsx', now: 'Feedback holds still unless a mic or person moves.', gone: 'Feedback never moves.' },
  { id: 'F003069', file: 'src/features/amp/ampContent.ts', now: 'a small but clearly audible step, and far from', gone: 'a clearly audible step, but far from' },
  { id: 'F003244', file: 'src/features/amp/ampContent.ts', now: 'Instrument cable is shielded, thin-core signal wire.', gone: 'Instrument cable is shielded, high-capacitance, thin-core signal wire.' },
  { id: 'F003345', file: 'src/features/amp/ampContent.ts', now: 'most modern touring amplifiers are switching designs with switch-mode supplies for this reason.', gone: 'modern touring amplifiers are switching designs with switch-mode supplies for exactly this reason.' },
  { id: 'F003402', file: 'src/features/amp/ampContent.ts', now: 'Waveform peaks are flattened near the rail voltage.', gone: 'Waveform peaks are flattened at the rail voltage.' },
  { id: 'F003060', file: 'src/features/amp/ampContent.ts', now: 'Class D is a switching design, and the classic version controls the switching with an analog signal.', gone: 'Class D is a switching topology, usually driven by analog modulation.' },
  { id: 'F008680', file: 'src/features/cymatics/materials.ts', now: 'Densest of the metals here, but stiffer than brass — its modes sit close to brass’s, well below aluminum’s.', gone: 'Densest of the metals here — every mode drops in pitch.' },
  { id: 'F008702', file: 'src/features/cymatics/membrane.ts', now: 'the cone moves fastest here for the least drive', gone: 'the cone travels furthest here for the least drive' },
  // owner 2026-11-21: American English in learner text (centre -> center)
  { id: 'F008777', file: 'src/features/cymatics/presets.ts', now: 'Center-driven plates only show modes that move at the center.', gone: 'Centre-driven plates only show centre-antinode modes.' },
  { id: 'F008833', file: 'src/features/cymatics/presets.ts', now: '— a harmonic series missing its fundamental. Most ears hear the pitch at the (1,1) mode.', gone: '— a harmonic series missing its fundamental, and the ear supplies the pitch.' },
  { id: 'F008847', file: 'src/features/cymatics/presets.ts', now: 'Crossovers hand over to a smaller driver below breakup, partly to avoid it and partly because the cone starts to beam (it sends the sound mostly straight ahead).', gone: 'Crossovers hand over below breakup for exactly this reason.' },
  // owner 2026-11-21: American English in learner text ("twice the mains" -> "twice the line frequency")
  { id: 'F012223', file: 'src/features/ear/modules/defects.ts', now: 'Ground-loop buzz (emulation) — this drill uses power-supply buzz at twice the line frequency (100/120 Hz) with even harmonics', gone: 'Ground-loop buzz (emulation) — rectification doubles the mains tone and stacks even harmonics.' },
  { id: 'F012342', file: 'src/features/ear/modules/spatial.ts', now: 'The wider one has more side signal (what differs between left and right) compared with its mid (what they share).', gone: 'different mid/side ratio — width is just the side channel’s level.' },
  { id: 'F012384', file: 'src/features/ear/modules/time.ts', now: 'You can rarely hear a flip on one signal alone.', gone: 'A lone flip on ONE signal is inaudible;' },
  { id: 'F012516', file: 'src/features/envelope/envelopeModel.ts', now: 'the whole time: that is why a peak meter and an average meter read close together on a trumpet note', gone: 'the whole time: this is what makes peak and average meters agree.' },
  { id: 'F000774', file: 'src/features/intro/labTermIntroData.ts', now: 'onto rows of jacks in one panel.', gone: 'onto one row of jacks.' },
  { id: 'F000774', file: 'src/features/intro/labTermIntroData.ts', now: 'A normalled point passes a default connection straight through until a patch breaks it (on a half-normalled point, only a plug in the input jack does).', gone: 'A normalled point passes a default connection straight through until you insert a cable.' },
  // owner 2026-11-15: "build waves 1 thru 3" (D62 adoption plan, item LIM-01): the card is now two sentences.
  { id: 'F000786', file: 'src/features/intro/labTermIntroData.ts', now: 'A limiter is a ceiling for loudness. Peaks that reach the line you set are pulled back down to it.', gone: 'A limiter is an extreme compressor with an infinite ratio. You set a threshold, and any signal above it is absolutely stopped from going higher. This protects against surprise clipping. Limiters are essential on the master bus and for safety on inputs.' },
  { id: 'F000800', file: 'src/features/intro/labTermIntroData.ts', now: 'Every patch builds a new instrument. Most hardware modulars have no fixed wiring and do not save your patch, and many players like it that way.', gone: 'Every patch builds a new instrument. Nothing is fixed and nothing is saved — that is the appeal.' },
  { id: 'F000760', file: 'src/features/intro/labTermIntroData.ts', now: 'the audio can be copied and moved with no added noise or quality loss, something older analog tape could not do. It is also easy to edit.', gone: 'the audio can be copied, edited, and moved with no added noise or quality loss, which was a problem with older analog tape.' },
  { id: 'F000843', file: 'src/features/intro/samplerStops.ts', now: 'Predict how loud a speaker reading 90 dB at 1 m is as you move away', gone: 'Predict how loud a 90 dB speaker is as you move away' },
  { id: 'F000849', file: 'src/features/intro/samplerStops.ts', now: 'Turn your phone into a rough live sound-level meter', gone: 'Turn your phone into a live sound-level meter' },
  { id: 'F002845', file: 'src/features/lab/understandingChecks.ts', now: 'so the filter can only change its level.', gone: 'so the filter can only make it quieter.' },
  { id: 'F002876', file: 'src/features/lab/understandingChecks.ts', now: 'and the carrier and ratio together set the pitch.', gone: 'and the pitch anchor stays at the carrier.' },
  { id: 'F002882', file: 'src/features/lab/understandingChecks.ts', now: 'Whole-number and other simple ratios put the sidebands on a harmonic series (pitched, brassy or organ-like). Ratios that are not simple, like 1.41, scatter them between harmonics', gone: 'Whole-number ratios put the sidebands on a harmonic series (pitched, brassy or organ-like). Other ratios scatter them between harmonics' },
  { id: 'F003009', file: 'src/features/lab/understandingChecks.ts', now: 'passes the highs and cuts the lows below its cutoff. The cut gets deeper the further down you go, at a steady slope.', gone: 'passes the highs and removes everything below its cutoff, at a fixed slope.' },
  { id: 'F002441', file: 'src/features/lab/understandingChecks.ts', now: 'Near 100% the repeats barely fade; past it they build up and run away.', gone: 'Near 100% the repeats run away.' },
  { id: 'F002566', file: 'src/features/lab/understandingChecks.ts', now: 'Oversampling processes the sound at a higher rate and filters out most of those harmonics before they can fold back.', gone: 'Oversampling processes at a higher rate and filters them out.' },
  { id: 'F002343', file: 'src/features/lab/understandingChecks.ts', now: 'Attack sets how fast the compressor clamps once the signal crosses the threshold. A slower attack lets most of the first few milliseconds — the hit — through, then', gone: 'Attack is how long the compressor waits before it clamps. A slower attack lets the first few milliseconds — the hit — pass untouched, then' },
  { id: 'F002646', file: 'src/features/lab/understandingChecks.ts', now: 'Hearing works on a roughly log scale, closer to octaves than to equal slices of hertz.', gone: 'Hearing divides the spectrum into octaves, not equal slices of hertz.' },
  { id: 'F002706', file: 'src/features/lab/understandingChecks.ts', now: 'Wide low frequencies can be phasey and unstable; mono lows stay solid on most systems', gone: 'Wide low frequencies are phasey and unstable; mono lows stay solid on every system' },
  { id: 'F002789', file: 'src/features/lab/understandingChecks.ts', now: 'Broadens it and lowers its peak, with almost no change to its frequency', gone: 'Broadens it and lowers its peak, without moving its frequency' },
  { id: 'F082413', file: 'src/features/production/postprod/stage2.data.ts', now: 'A checksum is better, and most offload tools run one for you.', gone: 'A checksum is better and usually automatic.' },
  { id: 'F082418', file: 'src/features/production/postprod/stage2.data.ts', now: 'A file browser can report success before every byte is safely on the drive, and does not read the copy back.', gone: 'which reports success as soon as the last byte is queued rather than when it is confirmed written.' },
  { id: 'F082433', file: 'src/features/production/postprod/stage2.data.ts', now: 'Dropped unconverted into a session that does not resample them, the odd ones out play at the wrong speed and pitch', gone: 'Dropped into a session unconverted, the odd ones out play at the wrong speed and pitch' },
  { id: 'F082685', file: 'src/features/production/postprod/stage4.data.ts', now: 'at a high level can damage your hearing for good,', gone: 'is the most common way that people working in audio lose hearing,' },
  { id: 'F082751', file: 'src/features/production/postprod/stage4.data.ts', now: 'the repair is often more audible than the fault was.', gone: 'the repair will be more audible than the fault was.' },
  { id: 'F082847', file: 'src/features/production/postprod/stage5.data.ts', now: 'help: "A common cause of obviously wrong tuning', gone: 'help: "The most common cause of obviously wrong tuning' },
  { id: 'F082907', file: 'src/features/production/postprod/stage5.data.ts', now: 'detail: "A common cause of obviously wrong tuning', gone: 'detail: "The most common cause of obviously wrong tuning' },
  { id: 'F082904', file: 'src/features/production/postprod/stage5.data.ts', now: 'At these settings the tools often flatten vibrato, shift formants,', gone: 'By default these tools flatten vibrato, shift formants,' },
  { id: 'F082910', file: 'src/features/production/postprod/stage5.data.ts', now: 'Corrected material often comes back a little tidier and at a slightly different level,', gone: 'Corrected material is usually a little louder and always a little tidier,' },
  { id: 'F082949', file: 'src/features/production/postprod/stage6.data.ts', now: 'If one path is a few milliseconds late, you hear a thin or hollow sound, not a delay.', gone: 'help: "Uncompensated latency on a parallel path is heard' },
  { id: 'F083000', file: 'src/features/production/postprod/stage6.data.ts', now: 'help: "Many listeners will not hear the format you mixed in.', gone: 'help: "Most listeners will not hear the format you mixed in.' },
  { id: 'F083072', file: 'src/features/production/postprod/stage6.data.ts', now: 'Center-channel speech buried under the folded-in music and effects is the classic result.', gone: 'Centre-channel speech that vanishes into a stereo downmix is the classic result.' },
  { id: 'F083201', file: 'src/features/production/postprod/stage7.data.ts', now: 'This is a common reason for a delivery to be rejected, and encoding usually makes it worse.', gone: 'This is the most common single cause of a delivery rejection, and it gets worse rather than better through encoding.' },
  { id: 'F083202', file: 'src/features/production/postprod/stage7.data.ts', now: 'Check the encoded version too — encoding usually raises true peak.', gone: 'Check the encoded version too — encoding raises true peak.' },
  { id: 'F083228', file: 'src/features/production/postprod/stage7.data.ts', now: 'Many of the faults that matter most here — a wrong version, a missing element, an edit that sounds wrong, an ending that is cut off — can pass every automated test.', gone: 'Every fault that matters most here — a wrong version, a missing element, an edit that reads badly, an ending that truncates — passes every automated test there is.' },
  { id: 'F083240', file: 'src/features/production/postprod/stage7.data.ts', now: 'A master that sits exactly on its ceiling will often exceed it once encoded, and the file the listener actually receives has not been checked.', gone: 'A master that sits exactly on its ceiling will exceed it once encoded, and nobody checks the file the listener actually receives.' },
  { id: 'F083371', file: 'src/features/production/postprod/stage8.data.ts', now: 'A revision can invalidate the checks that came before it,', gone: 'A revision invalidates the checks that came before it,' },
  { id: 'F083380', file: 'src/features/production/postprod/stage8.data.ts', now: 'This is one of the most common reasons a delivery is rejected,', gone: 'This is the single most common reason a delivery is rejected,' },
  { id: 'F083735', file: 'src/features/production/preprod/stage2.data.ts', now: 'Most publishing destinations set a loudness and peak requirement or target, and the numbers differ from one to the next.', gone: 'Most publishing destinations have a loudness and peak requirement, and the requirements are not the same.' },
  { id: 'F083747', file: 'src/features/production/preprod/stage2.data.ts', now: 'Settle both before the first take; fixing them later means a rate conversion, and a sync error can slip in.', gone: 'Both are settled before the first take or not at all.' },
  { id: 'F083804', file: 'src/features/production/preprod/stage3.data.ts', now: 'If yes, a qualified rigger must plan and sign off the rigging.', gone: 'If yes, a certified rigger must design and sign off the rigging.' },
  { id: 'F083806', file: 'src/features/production/preprod/stage3.data.ts', now: 'help: "Rigging is skilled, safety-critical work: most venues, unions and insurers require a recognized certification', gone: 'help: "Rigging is certified work: venues, unions and insurers require a recognized certification' },
  { id: 'F083895', file: 'src/features/production/preprod/stage3.data.ts', now: 'Rigging is skilled work that most venues, unions and insurers require a recognized certification for,', gone: 'Rigging is certified work that venues, unions and insurers require a recognized certification for,' },
  { id: 'F083895', file: 'src/features/production/preprod/stage3.data.ts', now: 'title: "Something is being flown and no qualified rigger is named"', gone: 'title: "Something is being flown and no certified rigger is named"' },
  { id: 'F083895', file: 'src/features/production/preprod/stage3.data.ts', now: 'fixHint: "Name a qualified rigger, confirm their certification with the venue or authority,', gone: 'fixHint: "Name a certified rigger, confirm their certification with the venue or authority,' },
  { id: 'F084254', file: 'src/features/production/preprod/stage5.data.ts', now: 'and a device left at the wrong sample rate may fail to lock, or give files that play at the wrong speed in the session. Both are easy to miss until playback.', gone: 'and a device left at the wrong sample rate records at the wrong speed. Both are silent until playback.' },
  { id: 'F084164', file: 'src/features/production/preprod/stage5.data.ts', now: 'a straight run into a mic, console or stage-box input usually needs a DI, unless it is a short run into an instrument (Hi-Z) input.', gone: 'only a straight run into a mic, console or stage-box input needs a DI.' },
  { id: 'F084175', file: 'src/features/production/preprod/stage5.data.ts', now: 'gain is set once, at line check or soundcheck, by a named person,', gone: 'gain is set once, during line check, by a named person,' },
  { id: 'F085120', file: 'src/features/soundsystems/capstones.ts', now: 'This lab’s amplifier has two channels: one mix each.', gone: 'An amplifier has two channels: one mix each.' },
  { id: 'F085298', file: 'src/features/soundsystems/check.ts', now: 'Walking forward is steady and skips nothing;', gone: 'Walking forward finds it in the fewest steps;' },
  // Lab fix round 2026-11-14 phase 2 (F2), owner: "Begin fixing all bugs found and do
  // obvious (my decision is not required) fixes as you suggestted in the report." —
  // the right options were shortened so they are not the one long line (the
  // audit's hedges "can be damaged" / "can overheat" are kept).
  { id: 'F085225', file: 'src/features/soundsystems/check.ts', now: 'The input can be damaged: the level is far too big', gone: 'The input is damaged — speaker level is far beyond what a line input tolerates' },
  { id: 'F085259', file: 'src/features/soundsystems/check.ts', now: 'To get loud it is driven into clipping, which can overheat tweeters', gone: 'Reaching level means driving it into clipping, which is what usually damages high-frequency drivers' },
  { id: 'F085331', file: 'src/features/soundsystems/configs.ts', now: 'A common club and touring layout. Low frequencies are hard to place by ear, so stereo subs gain little, and a low sound panned to one side is louder on that side of the room.', gone: 'The standard club and touring layout. Low frequencies are not localised, so stereo subs buy nothing and cost cancellation.' },
  { id: 'F085355', file: 'src/features/soundsystems/configs.ts', now: 'name: \'Lobby, recording and broadcast feeds\',', gone: 'name: \'Lobby, recording, broadcast and overflow feeds\',' },
  { id: 'F085404', file: 'src/features/soundsystems/configs.ts', now: 'long enough for good vertical control — a very short line, like four boxes, gives little control in the low mids.', gone: 'long enough to control — four boxes are a stack, not an array.' },
  { id: 'F085433', file: 'src/features/soundsystems/configs.ts', now: 'why: \'A line array’s controlled vertical coverage is the usual way to keep level at the back without spraying sound at the ceiling.', gone: 'why: \'Only a line array’s controlled vertical coverage keeps level at the back without a ceiling full of sound.' },
  { id: 'F085440', file: 'src/features/soundsystems/console.ts', now: 'turning a monitor aux master down changes nothing in the house.', gone: 'turning an aux master down changes nothing in the house.' },
  { id: 'F085443', file: 'src/features/soundsystems/console.ts', now: 'On most consoles its MUTE silences those channels and their sends.', gone: 'Its MUTE silences everything leaving those channels.' },
  { id: 'F085456', file: 'src/features/soundsystems/console.ts', now: 'matrix: \'A matrix usually mixes whole buses;', gone: 'matrix: \'A matrix mixes whole buses;' },
  { id: 'F085467', file: 'src/features/soundsystems/console.ts', now: 'matrix: \'A matrix mostly mixes BUSES, so on most consoles it can only choose channels', gone: 'matrix: \'A matrix mixes BUSES, so it can only choose channels' },
  { id: 'F085524', file: 'src/features/soundsystems/faults.ts', now: 'is almost always early in that channel’s own path: the mic, its cable, its input, or that channel’s own settings.', gone: 'is almost always in the first metre of that channel’s own path: the mic, its cable, or its input.' },
  { id: 'F085621', file: 'src/features/soundsystems/faults.ts', now: 'The limiter, not the amplifier, should set the ceiling.', gone: 'The amplifier must be the last stage to clip.' },
  { id: 'F085714', file: 'src/features/soundsystems/faults.ts', now: 'explain: \'An effects send usually follows the fader so', gone: 'explain: \'An effects send should follow the fader so' },
  { id: 'F085737', file: 'src/features/soundsystems/faults.ts', now: 'It should be off — the sub send is for low sources such as kick, bass, floor tom and keys.', gone: 'It should be off — only kick, bass, floor tom and keys belong there.' },
  { id: 'F085758', file: 'src/features/soundsystems/faults.ts', now: 'where the wavelengths are long enough to cancel over a wide area of the audience.', gone: 'where the wavelengths are long enough to cancel over the whole audience.' },
  { id: 'F085771', file: 'src/features/soundsystems/faults.ts', now: 'the console has no sub send — only the crossover', gone: 'the console cannot put vocals in the subs — only the crossover' },
  { id: 'F085898', file: 'src/features/soundsystems/loads.ts', now: 'Nothing plays; a solid-state amplifier is not harmed.', gone: 'Nothing plays; nothing is harmed.' },
  { id: 'F085900', file: 'src/features/soundsystems/loads.ts', now: 'an 8 Ω box often dips to about 5–6 Ω at some frequencies,', gone: 'an 8 Ω box dips to 5–6 Ω at some frequencies,' },
  { id: 'F085901', file: 'src/features/soundsystems/loads.ts', now: 'For a solid-state amplifier like this one, a higher impedance is safe; the amplifier just delivers less power to the speakers.', gone: 'A higher load is always safe; it just draws less power.' },
  { id: 'F086697', file: 'src/features/speech/speechModel.ts', now: 'micNote: \'S and Z, and the lower SH, are the sibilants (hissing sounds) that a de-esser turns down.', gone: 'micNote: \'S and Z are the sibilants a de-esser hunts.' },
  { id: 'F086701', file: 'src/features/speech/speechModel.ts', now: 'how: \'The mouth passage is blocked (lips for M, tongue for N and NG) and the soft palate drops,', gone: 'how: \'The mouth is closed and the soft palate drops,' },
  { id: 'F086715', file: 'src/features/speech/speechModel.ts', now: 'on S and Z makes intense hiss between roughly 4 and 10 kHz (SH a little lower);', gone: 'on S, Z and SH makes intense hiss between roughly 4 and 10 kHz;' },
  { id: 'F086666', file: 'src/features/speech/speechModel.ts', now: 'pulls back together, about 80 to several hundred times a second', gone: 'pulls back together, a hundred or more times a second' },
  { id: 'F086671', file: 'src/features/speech/speechModel.ts', now: 'The tongue presses or nearly presses on its front ridge for T, D and S, and further back for SH and Y.', gone: 'The tongue presses or nearly presses against it for T, D, S, SH and Y.' },
  { id: 'F000152', file: 'src/features/startHere/startHereContent.ts', now: 'a real speaker cone moves tens to many thousands of times a second', gone: 'a real speaker cone moves tens to thousands of times a second' },
  { id: 'F000276', file: 'src/features/startHere/startHereContent.ts', now: 'In most digital gear a signal cannot go above 0 dBFS.', gone: 'A digital signal cannot go above 0 dBFS.' },
  { id: 'F000022', file: 'src/features/startHere/startHereContent.ts', now: 'def: \'Sound turned into a signal by equipment, or a signal that equipment made (like a test tone), so it can be carried,', gone: 'def: \'Sound that equipment has turned into a signal, so it can be carried,' },
  { id: 'F088108', file: 'src/features/tools/learn/concepts.ts', now: 'Milliseconds between spikes convert to extra path length: about 34 cm per millisecond.', gone: 'Milliseconds between spikes convert directly to distances in the room.' },
  { id: 'F088117', file: 'src/features/tools/learn/concepts.ts', now: 'and treats a one-number value (often the 500 Hz–1 kHz average) as a summary of the mids only.', gone: 'and treats any one-number answer as marketing.' },
  { id: 'F088125', file: 'src/features/tools/learn/concepts.ts', now: 'A spectrogram is the most common display', gone: 'A spectrogram is the only common display' },
  { id: 'F088076', file: 'src/features/tools/learn/concepts.ts', now: 'RTA alone is not a complete system-tuning method.', gone: 'RTA alone is never a system-tuning method.' },
  { id: 'F088090', file: 'src/features/tools/learn/concepts.ts', now: 'The acoustic copy of the signal has to physically travel from the loudspeaker to the microphone, and digital gear in the path adds its own delay on top. Professional dual-channel analysis lives or dies on compensating for that total delay,', gone: 'Electricity through an analyzer is effectively instant, but the acoustic copy of the signal has to physically travel from the loudspeaker to the microphone. Professional dual-channel analysis lives or dies on compensating for that travel time,' },
  { id: 'F088170', file: 'src/features/tools/learn/hzcounter.ts', now: 'and physically incapable of measuring most audio-band frequencies.', gone: 'and physically incapable of measuring audio-band frequencies.' },
  { id: 'F088274', file: 'src/features/tools/learn/signalgen.ts', now: 'which is why log sweeps are the most common excitation for', gone: 'which is why log sweeps are the standard excitation for' },
  { id: 'F088336', file: 'src/features/tools/learn/spl.ts', now: 'while a steady sine keeps the two only about 3 dB apart.', gone: 'and steady pink noise can do the opposite.' },
  { id: 'F088490', file: 'src/screens/tools/ExposureMonitorScreen.tsx', now: '5 dB standard of US workplace law (OSHA) it takes 5 dB', gone: 'occupational-style 5 dB standard it takes 5 dB' },
  { id: 'F088622', file: 'src/screens/tools/SignalGenScreen.tsx', now: 'The sweep that sounds even, and the one most measurement uses.', gone: 'The sweep that sounds even, and the one measurement uses.' },
  { id: 'F088632', file: 'src/screens/tools/SignalGenScreen.tsx', now: '— the frequency is very close, the LEVEL is not.', gone: '— the frequency is exact, the LEVEL is not.' },
  { id: 'F088637', file: 'src/screens/tools/SignalGenScreen.tsx', now: 'LEVEL moves in 3 dB steps from −60 to 0 dBFS · default −20 (an extra stop of its own) ·', gone: 'LEVEL moves in 3 dB steps · −60…0 dBFS · default −20 ·' },
  { id: 'F088617', file: 'src/screens/tools/SignalGenScreen.tsx', now: 'The most common measuring and tuning noise.', gone: 'THE measurement and tuning noise.' },
];

for (const c of CASES) {
  test(`${c.id}: corrected wording present, wrong claim gone`, () => {
    const src = read(c.file);
    assert.ok(src.includes(c.now), `${c.id}: expected new wording in ${c.file}`);
    assert.ok(!src.includes(c.gone), `${c.id}: old wording still in ${c.file}`);
  });
}

test('no E_other file says comb filtering cancels pitches or notes', () => {
  const files = [...new Set(CASES.map((c) => c.file))];
  for (const f of files) assert.doesNotMatch(read(f), /(pitches|notes) (cancel|drop out)|cancels? (some )?(pitches|notes)/i, f);
});
