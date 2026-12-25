/**
 * Sound Systems Lab — the fault library (TROUBLESHOOT mode, chapter 14).
 *
 * Twenty-two faults from the owner's brief, each a pure record: the symptom
 * as reported, the system in play, what a technician READS at every station
 * from the source forward, the one station the fault lives at, and the
 * diagnosis options. The bench renders readings from this file and never
 * re-keys them; test/soundSystemsEngine.test.ts pins that every case is
 * healthy before its fault station, not healthy at it, and solvable by a
 * forward walk.
 *
 * The discipline the mode teaches — start where the signal begins, move
 * toward the listener, and stop at the first station whose reading changes —
 * is graded by `isForwardWalk`, not just the final answer.
 */
import { STATION_ORDER, type GearKind, type Station } from './types';

export type Flag = 'hum' | 'distortion' | 'polarity' | 'intermittent' | 'early' | 'feedback' | 'dropout' | 'clicks' | 'limiting' | 'wrongContent';

export type Reading = {
  signal: 'none' | 'low' | 'ok' | 'hot' | 'clip';
  note: string;
  flags?: readonly Flag[];
};

export type FaultGroup = 'dead' | 'level' | 'routing' | 'time' | 'digital';

export const FAULT_GROUPS: readonly { id: FaultGroup; title: string; blurb: string }[] = [
  { id: 'dead', title: 'Dead signal', blurb: 'No sound at all, or no sound from one place. The walk finds where the signal stops.' },
  { id: 'level', title: 'Level, noise and distortion', blurb: 'There is sound, but something is wrong with it: clipping, hum, squashed peaks or a rattle. The walk finds where clean turns dirty.' },
  { id: 'routing', title: 'Routing', blurb: 'The signal exists and arrives somewhere — just not where it should.' },
  { id: 'time', title: 'Time, polarity and crossover', blurb: 'All the sound is there, but the parts do not line up in time, polarity or frequency.' },
  { id: 'digital', title: 'Digital, network and acoustic', blurb: 'Faults you hear as clicks, dropouts or a ring. You solve them by checking step by step, not by swapping boxes.' },
];

export type FaultCase = {
  id: string;
  group: FaultGroup;
  title: string;
  /** What was reported, in the words it arrives in. */
  symptom: string;
  /** The system in play. */
  setup: string;
  /** Readings, one per station of STATION_ORDER. */
  reads: Record<Station, Reading>;
  faultAt: Station;
  /** Where a professional STARTS: the symptom already clears everything
   *  before this station (a whole-PA fault starts at the console meters; a
   *  single dead channel starts at its source). */
  startAt: Station;
  /** Station labels for this scenario when the path is not the house path
   *  (a monitor fault walks aux → monitor amp → wedge → performer). */
  labels?: Partial<Record<Station, string>>;
  /** Glyphs for those stations. */
  kinds?: Partial<Record<Station, GearKind | 'listener'>>;
  options: readonly string[];
  correct: number;
  /** ADDITIVE (lab fix round 2026-11-14, phase 2, F2): one line per option
   *  saying why THAT option is not the fault (null for the right one), shown
   *  on a wrong pick. It points at the evidence; it never names the answer. */
  why?: readonly (string | null)[];
  explain: string;
  fix: string;
  /** Why the forward walk found it, in one sentence. */
  forward: string;
  /** SH-69 (owner 2026-11-15: "build waves 1 thru 3", D62 adoption plan):
   *  the rule to remember, one short sentence, printed as "Fixed. <rule>"
   *  once the case is solved (the DJ lab's "Fixed." lines, copied here). */
  rule: string;
};

const OK: Record<Station, string> = {
  source: 'The performer is on; the microphone is live and its switch is on.',
  cable: 'Continuity good — swapping to a known-good cable changes nothing.',
  stagebox: 'Input LED shows signal on the expected channel.',
  consoleIn: 'Channel meter reads a healthy average around −18 dBFS, peaks near −8.',
  consoleOut: 'Main bus meter follows the channels; the output is patched where expected.',
  processor: 'Input and output meters show signal on every band; no limiter light.',
  amp: 'Signal LEDs on, no clip light, both channels alike.',
  speaker: 'Cabinet plays cleanly at the expected level.',
  listener: 'Clean, at the right level, arriving on time.',
};

/** Build the readings: healthy up to `faultAt`, then `after` from there on,
 *  with per-station overrides where the reading needs its own words. */
function reads(faultAt: Station, after: Reading, overrides: Partial<Record<Station, Reading>> = {}): Record<Station, Reading> {
  const idx = STATION_ORDER.indexOf(faultAt);
  const out = {} as Record<Station, Reading>;
  STATION_ORDER.forEach((s, i) => {
    out[s] = overrides[s] ?? (i < idx ? { signal: 'ok', note: OK[s] } : after);
  });
  return out;
}

export const FAULTS: readonly FaultCase[] = [
  /* ── DEAD SIGNAL ────────────────────────────────────────────────────── */
  {
    id: 'nothing',
    startAt: 'consoleIn',
    group: 'dead',
    title: 'No sound anywhere',
    symptom: '“Nothing is coming out. Anywhere.”',
    setup: 'Club system: digital stagebox, console at front of house, processor, two amplifier channels, passive tops and subs.',
    faultAt: 'consoleOut',
    reads: reads(
      'consoleOut',
      { signal: 'none', note: 'Dark. Nothing arrives.' },
      {
        consoleIn: { signal: 'ok', note: 'Every channel meter is moving — the band is clearly there in the console.' },
        consoleOut: { signal: 'none', note: 'The MAIN bus meter sits at nothing while the channel meters dance. The main MUTE button is lit.' },
        amp: { signal: 'none', note: 'Signal LEDs dark on every channel. Power is on.' },
        listener: { signal: 'none', note: 'Silence.' },
      },
    ),
    options: ['The main bus is muted at the console', 'The amplifier rack has lost power', 'Every microphone cable has failed', 'The loudspeakers are damaged'],
    correct: 0,
    why: [null, 'The signal is already missing at the console output, before any amplifier: look again at that reading.', 'Every channel meter was moving at the console input, so the microphones and their cables are working.', 'Damaged loudspeakers would not stop the main bus meter at the console; look at the console readings.'],
    explain: 'The channel meters move and the main meter does not, so the fault is between them, at the main bus. The lit MUTE button confirms it. The amplifiers are dark because nothing is being sent, not because they failed.',
    fix: 'Un-mute the main bus. Then ask how it got muted: a mute group, a scene recall, or a hand.',
    forward: 'Two probes at the console settled it; swapping cables or checking amplifiers would have been guessing at the far end.',
    rule: 'When channel meters move but the main meter does not, the fault is between them:  check the main bus mute before any cable or amplifier.',
  },
  {
    id: 'one-input',
    startAt: 'source',
    group: 'dead',
    title: 'One input has no sound',
    symptom: '“The lead vocal is dead. Everything else is fine.”',
    setup: 'Vocal mic on a 10 m XLR to the stagebox; the rest of the band is playing normally.',
    faultAt: 'cable',
    reads: reads(
      'cable',
      { signal: 'none', note: 'Nothing on this channel.' },
      {
        cable: { signal: 'none', note: 'Swap in a known-good cable: the channel comes alive. The original reads open on pin 2 on the tester.' },
        stagebox: { signal: 'none', note: 'No input LED on channel 1. Channels 2–16 show signal.' },
        consoleIn: { signal: 'none', note: 'Channel 1 meter flat. Every other channel is normal.' },
        consoleOut: { signal: 'ok', note: 'The main mix carries everything except the vocal.' },
        processor: { signal: 'ok', note: OK.processor },
        amp: { signal: 'ok', note: OK.amp },
        speaker: { signal: 'ok', note: OK.speaker },
        listener: { signal: 'ok', note: 'The band is there. The singer is missing.' },
      },
    ),
    options: ['A faulty microphone cable', 'The main bus is muted', 'An amplifier channel has failed', 'The crossover is set wrong'],
    correct: 0,
    why: [null, 'The rest of the band plays through the same main bus, so it is not muted.', 'The rest of the band comes out of the same amplifiers.', 'A crossover acts on everything that reaches the loudspeakers, not on one input.'],
    explain: 'The source is fine, but the first station after it is not. When one channel is dead and the rest of the band is playing, the fault is almost always early in that channel’s own path: the mic, its cable, its input, or that channel’s own settings.',
    fix: 'Replace the cable and tag the bad one so it does not go back in the case.',
    forward: 'One channel down and everything else fine says the fault is upstream of where the channels combine — so start at that channel’s source.',
    rule: 'When one channel is dead and the rest are fine, look early in that channel’s own path: its mic, its cable, its input.',
  },
  {
    id: 'left-dead',
    startAt: 'consoleOut',
    group: 'dead',
    title: 'Left loudspeaker has no sound',
    symptom: '“Only the right side is playing.”',
    setup: 'Stereo mains on a two-channel amplifier fed from the processor.',
    faultAt: 'amp',
    reads: reads(
      'amp',
      { signal: 'none', note: 'Nothing on the left.' },
      {
        consoleOut: { signal: 'ok', note: 'Main L and R meters read the same.' },
        processor: { signal: 'ok', note: 'Left and right outputs both show signal.' },
        amp: { signal: 'none', note: 'Channel A: PROTECT lit, no signal LED. Channel B normal.' },
        speaker: { signal: 'none', note: 'Left cabinet silent; right cabinet fine.' },
        listener: { signal: 'ok', note: 'Everything arrives from the right only.' },
      },
    ),
    options: ['The left amplifier channel is in protect', 'The left console output is muted', 'The left loudspeaker cable is reversed', 'The left microphones are dead'],
    correct: 0,
    why: [null, 'The console output reads healthy: the left side leaves the console fine.', 'A reversed speaker cable flips polarity; the box would still play.', 'The right side plays the same microphones, so they are alive.'],
    explain: 'Console and processor both show left and right — so nothing upstream of the amplifier is the cause. The amplifier’s own PROTECT light names the station. A loudspeaker with reversed polarity would still play, and a muted console output would show on the console meter.',
    fix: 'Find WHY it went into protect before resetting it: a shorted speaker cable, a load below its minimum, or overheating. Clear the cause, then power-cycle the channel.',
    forward: 'Three probes: console, processor, amplifier. The first station whose reading changed was the answer.',
    rule: 'A light on the box is a reading: a lit PROTECT means the sound stops at the amplifier. Find the cause before you reset it.',
  },
  {
    id: 'subs-dead',
    startAt: 'consoleOut',
    group: 'dead',
    title: 'Subwoofers have no output',
    symptom: '“The tops sound fine but there is no low end at all.”',
    setup: 'Aux-fed subwoofers: Aux 6 on the console feeds the processor’s LOW input; the tops come from the main mix.',
    faultAt: 'consoleOut',
    reads: reads(
      'consoleOut',
      { signal: 'none', note: 'No low end.' },
      {
        consoleOut: { signal: 'none', note: 'Main L/R meters healthy. The AUX 6 SUB master fader is all the way down and its meter is dark.' },
        processor: { signal: 'none', note: 'LOW input meter dark; HIGH inputs normal.' },
        amp: { signal: 'none', note: 'Sub amplifier channel: no signal LED.' },
        speaker: { signal: 'none', note: 'Subs silent. Tops normal.' },
        listener: { signal: 'ok', note: 'Full range from the tops, nothing beneath.' },
      },
    ),
    options: ['The sub aux master is down at the console', 'The subwoofer amplifier has failed', 'The crossover is set far too high', 'The kick microphone cable is open'],
    correct: 0,
    why: [null, 'Look at the console output reading: the subs’ feed is already missing before any amplifier.', 'A crossover set too high sends MORE to the subs, not nothing.', 'Bass and keys go to the subs too, and the subs are not playing those either.'],
    explain: 'With aux-fed subs the sub feed is its own bus. The main meters cannot tell you about it — only the aux master can, and it is down. The amplifier is dark because it is being fed nothing.',
    fix: 'Raise the Aux 6 master to its show position. Save it in the scene so a recall cannot lose it again.',
    forward: 'An aux-fed sub adds a station the main mix never passes through. Probe the bus that actually feeds the subs, not the one that feeds the tops.',
    rule: 'An aux-fed sub has its own bus: the main meters do not show it, so check its own master and meter.',
  },
  {
    id: 'mixer-not-speaker',
    startAt: 'consoleOut',
    group: 'dead',
    title: 'Signal reaches the mixer but not the loudspeakers',
    symptom: '“Meters are moving on the mixer. Nothing from the PA.”',
    setup: 'The console feeds a loudspeaker management processor, then the amplifiers, then passive cabinets.',
    faultAt: 'processor',
    reads: reads(
      'processor',
      { signal: 'none', note: 'Dark.' },
      {
        consoleOut: { signal: 'ok', note: 'Main meters healthy; main outputs patched to the processor inputs.' },
        processor: { signal: 'none', note: 'INPUT meters lit. Every OUTPUT shows MUTE. A preset was recalled, and it came up with its outputs muted, as happens on many processors.' },
        amp: { signal: 'none', note: 'No signal LEDs.' },
        speaker: { signal: 'none', note: 'Silent.' },
        listener: { signal: 'none', note: 'Silence.' },
      },
    ),
    options: ['The processor’s outputs are muted', 'The console main bus is muted', 'The loudspeaker cables are unplugged', 'The microphones are switched off'],
    correct: 0,
    why: [null, 'The console output read healthy: the main bus is leaving the console.', 'Unplugged speaker cables would leave the amplifiers’ signal LEDs lit; check what reaches the amplifiers.', 'The console meters are moving, so the microphones are on.'],
    explain: 'Signal goes into this box and nothing comes out, so the fault is in this box. Many processors mute their outputs on preset recall so that a wrong preset cannot destroy loudspeakers. You have to un-mute them yourself, on purpose.',
    fix: 'Confirm the preset matches the loudspeakers, then un-mute the outputs one at a time at low level.',
    forward: 'The console meters already proved that everything upstream was working. Starting at the console output and walking forward reached the processor in two probes.',
    rule: 'When signal goes into a box and nothing comes out, the fault is in that box, even when every cable is good.',
  },
  {
    id: 'intermittent',
    startAt: 'source',
    group: 'dead',
    title: 'Sound cuts in and out',
    symptom: '“The bass keeps dropping out. Sometimes it crackles.”',
    setup: 'Bass guitar into a DI box; XLR from the DI to the stagebox.',
    faultAt: 'cable',
    reads: reads(
      'cable',
      { signal: 'ok', note: 'The bass is there, then it drops out.', flags: ['intermittent'] },
      {
        source: { signal: 'ok', note: 'The bass amp on stage, fed from the DI’s THRU, is clean and steady — instrument and DI are fine.' },
        cable: { signal: 'ok', note: 'Wiggle the XLR where it enters the DI: the channel crackles and drops. The strain relief spins loose.', flags: ['intermittent'] },
        stagebox: { signal: 'ok', note: 'Input LED flickers with the wiggle.', flags: ['intermittent'] },
        consoleIn: { signal: 'ok', note: 'Channel meter drops to nothing in bursts.', flags: ['intermittent'] },
        listener: { signal: 'ok', note: 'The bass vanishes for a beat whenever the player moves.', flags: ['intermittent'] },
      },
    ),
    options: ['A loose XLR connector at the DI', 'The amplifier goes into protect', 'The processor limiter is holding the level down', 'The channel is patched from the wrong input'],
    correct: 0,
    why: [null, 'Only the bass drops out; an amplifier in protect would take everything on its side with it.', 'A limiter squashes level; it does not crackle or cut out one instrument.', 'A wrong patch is steady silence, not a crackle that comes and goes.'],
    explain: 'An intermittent fault does not show up in a test while nothing moves. The clue is that it follows movement, and the first station that moves with the player is the cable at the DI.',
    fix: 'Replace the cable now; repair the strain relief later. Never put an intermittent cable back in service until it has been repaired and tested.',
    forward: 'Wiggle while you watch, from the source forward. The station that flickers under your hand is the fault.',
    rule: 'An intermittent fault follows movement: move each cable and connector while you watch the reading.',
  },

  /* ── LEVEL, NOISE, DISTORTION ───────────────────────────────────────── */
  {
    id: 'driver',
    startAt: 'consoleOut',
    group: 'level',
    title: 'Loudspeaker produces distortion',
    symptom: '“The left top buzzes on every low note.”',
    setup: 'Two passive tops on one amplifier channel pair; processor limiters set for the cabinets.',
    faultAt: 'speaker',
    reads: reads(
      'speaker',
      { signal: 'ok', note: 'A buzz and a rattle on low notes.', flags: ['distortion'] },
      {
        consoleOut: { signal: 'ok', note: 'Main meters healthy, nowhere near clip.' },
        processor: { signal: 'ok', note: 'No limiter activity. Outputs clean on the analyzer.' },
        amp: { signal: 'ok', note: 'No clip light at any level. Both channels show identical drive.' },
        speaker: { signal: 'ok', note: 'The left cabinet buzzes and rattles on low notes at ANY level; the right cabinet on the same drive is clean. Swap the cabinets: the buzz moves with the box.', flags: ['distortion'] },
        listener: { signal: 'ok', note: 'There is a rattle on every bass note from the left.', flags: ['distortion'] },
      },
    ),
    options: ['A damaged loudspeaker driver', 'The amplifier is clipping', 'A console preamp is overloaded', 'A ground loop'],
    correct: 0,
    why: [null, 'The amplifier reading showed no clip light at any level.', 'The console output read clean, nowhere near clip.', 'A ground loop hums; this buzz follows the low notes and stays with one box.'],
    explain: 'Every electrical station reads clean and the buzz moves with the cabinet when you swap them. Distortion that is present at any level and lives in one box is mechanical — a torn cone, a rubbing coil, a loose part.',
    fix: 'Take the cabinet out of service and repair the driver. Check the limiter settings that were supposed to protect it.',
    forward: 'Clean at the console, clean at the processor, clean at the amplifier — the first dirty reading was the last station, so the fault is there and not before.',
    rule: 'When every electrical reading is clean and the fault moves with the cabinet, it is mechanical, inside that box.',
  },
  {
    id: 'amp-clip',
    startAt: 'consoleOut',
    group: 'level',
    title: 'Amplifier clips',
    symptom: '“It gets harsh and nasty as soon as the band gets loud.”',
    setup: 'Club system: console, loudspeaker processor with limiters, power amplifiers and passive tops. The band has just started its loud set.',
    faultAt: 'amp',
    reads: reads(
      'amp',
      { signal: 'clip', note: 'Harsh on every loud passage.', flags: ['distortion'] },
      {
        consoleOut: { signal: 'ok', note: 'Main meters peak around −6 dBFS — healthy headroom.' },
        processor: { signal: 'ok', note: 'Outputs peak around +16 dBu on loud passages; the limiter threshold reads +20 — it never engages.' },
        amp: { signal: 'clip', note: 'CLIP LEDs flash on every loud passage. With the attenuators open this amplifier is at full output by +4 dBu, so everything above that is flattened — and the limiter upstream is set higher than the amplifier’s clip point, so it never engages.', flags: ['distortion'] },
        speaker: { signal: 'hot', note: 'Harsh, flattened transients; the horns are working hard.', flags: ['distortion'] },
        listener: { signal: 'hot', note: 'Loud and ugly at the same moment.', flags: ['distortion'] },
      },
    ),
    options: ['The amplifier is driven into clipping', 'A loudspeaker driver is damaged', 'A console channel is clipping', 'A digital clock error in the system'],
    correct: 0,
    why: [null, 'A damaged driver buzzes at any level; this only happens when the band gets loud.', 'The console output reading was clean.', 'A clock error clicks on every channel at once; it does not get harsh with level.'],
    explain: 'The console and the processor have headroom; the first station to run out of it is the amplifier. A clipped amplifier delivers flattened, high-frequency-rich waveforms that heat tweeters — the distortion is a warning of damage to come.',
    fix: 'Bring the amplifier attenuators down (or lower the processor output) until the limiter engages before the amplifier clips, and confirm the limiter thresholds match the cabinets. The limiter, not the amplifier, should set the ceiling.',
    forward: 'Headroom is checked in order. The first station with no headroom left is where the gain structure went wrong.',
    rule: 'Headroom is checked in order: the first station that runs out of it is where the gain structure went wrong.',
  },
  {
    id: 'hum-keys',
    startAt: 'source',
    // SS-09: the stage-input station said "Not in this path"; it now names
    // what is there (nothing) so the station and its reading agree.
    labels: { stagebox: 'No stagebox' },
    group: 'level',
    title: 'Loud hum or buzz',
    symptom: '“There is a hum on the keyboards.”',
    setup: 'Keyboard on stage, cabled to a line input at front of house.',
    faultAt: 'cable',
    reads: reads(
      'cable',
      { signal: 'ok', note: 'Hum under the keys.', flags: ['hum'] },
      {
        source: { signal: 'ok', note: 'On headphones at the keyboard: clean.' },
        cable: { signal: 'ok', note: 'A 20 m UNBALANCED instrument cable. Unplug its far end from the input: the hum stops, and so do the keys. Move it near the lighting cable: it gets louder.', flags: ['hum'] },
        stagebox: { signal: 'ok', note: 'There is no stagebox on this run: the keyboard cable goes straight to front of house, so there is no balanced line and no DI. That is your first clue. The keys still hum here.', flags: ['hum'] },
        consoleIn: { signal: 'ok', note: 'Hum on the keys channel only. Mute it: silence.', flags: ['hum'] },
        listener: { signal: 'ok', note: 'A steady hum whenever the keys channel is open.', flags: ['hum'] },
      },
    ),
    options: ['A long unbalanced cable picking up hum', 'A damaged driver in the loudspeaker', 'The amplifier is clipping on peaks', 'The channel is on the wrong bus'],
    correct: 0,
    why: [null, 'The hum is only on the keyboard channel; a damaged driver would buzz on everything it plays.', 'Clipping is distortion on loud notes; this hum is there between notes too.', 'A wrong bus changes where the keys go; it does not add a hum.'],
    explain: 'The source is clean; the first station that adds the hum is the cable, and it is unbalanced over a distance no unbalanced cable should run. A DI converts the signal to balanced mic level at the keyboard, and the long balanced run then rejects interference.',
    fix: 'Put a DI box at the keyboard and run an XLR cable from it to a microphone input. If the keyboard has balanced XLR outputs, run those direct instead. Use the ground lift on the DI if a ground loop remains.',
    forward: 'The hum was NOT at the source. Probing the source first ruled out the keyboard in one step and pointed at the next station.',
    rule: 'A long run needs a balanced line: put a DI at the source, so the long run can reject hum.',
  },
  {
    id: 'ground-loop',
    startAt: 'consoleIn',
    // SS-09 (owner 2026-11-15: "build waves 1 thru 3"): every station reads
    // what its name says. The processor station read "Not in the chain" and
    // the powered top was two look-alike stations ("Powered cabinet", then a
    // humming "Loudspeaker"); now the long cable, the amplifier inside the
    // top and the top itself each read for themselves.
    labels: { processor: 'Long cable', amp: 'Amp inside the top', speaker: 'Powered top' },
    kinds: { processor: 'snake', amp: 'amp', speaker: 'poweredSpeaker' },
    group: 'level',
    title: 'Hum through the system',
    symptom: '“A hum that is there even when everything is muted.”',
    setup: 'Console at front of house; a powered top on stage, fed by one long signal cable.',
    faultAt: 'speaker',
    reads: reads(
      'speaker',
      { signal: 'ok', note: 'Hum, regardless of the mix.', flags: ['hum'] },
      {
        consoleIn: { signal: 'ok', note: 'Every channel clean. Mute them all: the hum continues.' },
        consoleOut: { signal: 'ok', note: 'Main meter shows nothing with everything muted — the hum is NOT in the console.' },
        processor: { signal: 'ok', note: 'One long line-level cable carries the main mix from front of house to the powered top. Tested on its own: continuity good on all three pins.' },
        amp: { signal: 'ok', note: 'The amplifier built into the powered top. Unplug the signal cable at the cabinet and the top is silent: the amplifier itself adds no hum.' },
        speaker: { signal: 'ok', note: 'Plug the SIGNAL cable back in: the hum returns. Plug it in through a ground-isolating transformer: the hum stops. Two circuits, two grounds, one cable shield joining them.', flags: ['hum'] },
        listener: { signal: 'ok', note: 'A hum that has nothing to do with the mix.', flags: ['hum'] },
      },
    ),
    options: ['A ground loop through the cable shield', 'A damaged driver in the powered top', 'Dimmer noise entering the microphones', 'The console main bus is clipping'],
    correct: 0,
    why: [null, 'A damaged driver distorts the music; it does not hum with everything muted.', 'Every channel is muted and the hum goes on, so it is not coming in through the microphones.', 'With everything muted the main meter shows nothing, and clipping needs a signal.'],
    explain: 'Hum that survives muting every channel is not signal — it is a current flowing between two grounds through the cable shield. A balanced input rejects it only when the shield is bonded to the chassis at the jack; where the shield lands on the audio circuit ground instead (a pin-1 problem), or the run is unbalanced, that current becomes hum. The station where it enters is the cabinet at the far end of that cable.',
    fix: 'Feed the console and every powered loudspeaker from the same power distribution, on one ground reference, or isolate the signal path at the cabinet with a transformer. Never lift an AC safety ground.',
    forward: 'The console proved itself clean with two probes. Walking on to the cabinet found the loop; guessing at the microphones would never have.',
    rule: 'Two power circuits joined by one cable shield make a ground loop: power everything from one distribution, or isolate the signal.',
  },
  {
    id: 'limiter',
    startAt: 'consoleOut',
    group: 'level',
    title: 'Excessive limiter activity',
    symptom: '“It will not get loud. It just sounds squashed.”',
    setup: 'Club system: console, loudspeaker processor with limiters, amplifiers and passive tops.',
    faultAt: 'processor',
    reads: reads(
      'processor',
      { signal: 'low', note: 'Squashed and quiet.', flags: ['limiting'] },
      {
        consoleOut: { signal: 'ok', note: 'Main meters healthy and well below clip.' },
        processor: { signal: 'low', note: 'LIMIT LEDs solid on the HIGH outputs at moderate level; the threshold reads 0 dBu where this amplifier-and-cabinet pairing needs about +10. The preset name is for a different cabinet.', flags: ['limiting'] },
        amp: { signal: 'low', note: 'Signal present, never near clip.' },
        speaker: { signal: 'low', note: 'Quiet, flattened — every transient shaved off.', flags: ['limiting'] },
        listener: { signal: 'low', note: 'Loud passages do not get louder. They sound smaller.', flags: ['limiting'] },
      },
    ),
    options: ['The processor limiter is set far too low', 'The amplifier is clipping on loud passages', 'The console main fader is too low', 'A loudspeaker driver is damaged'],
    correct: 0,
    why: [null, 'A clipping amplifier gets harsh; this gets squashed and refuses to get louder.', 'The console output read healthy, well below clip: the level leaving the console is fine.', 'A damaged driver buzzes or rattles; it does not hold the whole system down.'],
    explain: 'The console has level to give and the amplifier is nowhere near clipping; the station shaving the peaks is the processor, and its LIMIT lights say so. A limiter set for a smaller box protects a box you do not have.',
    fix: 'Load the preset for THESE cabinets, or set the limiter thresholds from the manufacturer’s data for this amplifier and cabinet pairing.',
    forward: 'Level was traced in order: enough at the console, too little after the processor. The change happened in one box.',
    rule: 'A limiter belongs to one cabinet: load the preset for the boxes you actually have.',
  },

  /* ── ROUTING ────────────────────────────────────────────────────────── */
  {
    id: 'wrong-patch',
    startAt: 'stagebox',
    group: 'routing',
    title: 'Incorrect digital patch',
    symptom: '“The vocal is plugged in and the box shows signal, but the channel is dead.”',
    setup: 'Digital stagebox on stage; the console takes every input over the network link.',
    faultAt: 'consoleIn',
    reads: reads(
      'consoleIn',
      { signal: 'none', note: 'Nothing on channel 1.' },
      {
        stagebox: { signal: 'ok', note: 'Input 5 LED shows signal every time the singer speaks.' },
        consoleIn: { signal: 'none', note: 'Channel 1 meter flat. Its INPUT PATCH reads “Stagebox 4” — the singer is on input 5.' },
        consoleOut: { signal: 'ok', note: 'The band is in the main mix; the vocal is not.' },
        processor: { signal: 'ok', note: OK.processor },
        amp: { signal: 'ok', note: OK.amp },
        speaker: { signal: 'ok', note: OK.speaker },
        listener: { signal: 'ok', note: 'Band present, vocal absent.' },
      },
    ),
    options: ['The channel is patched from the wrong input', 'The vocal microphone is dead', 'The main bus is muted at the console', 'The house amplifier is in protect'],
    correct: 0,
    why: [null, 'The stagebox input LED lights when the singer speaks, so the microphone works.', 'The rest of the band is in the house, through the same main bus.', 'The channel meter itself is flat, so the loss is before any amplifier.'],
    explain: 'The box proves the signal arrived. The first station that does not see it is the console channel — and on a digital system, which physical input a channel listens to is a setting, not a plug.',
    fix: 'Patch channel 1 from stagebox input 5 (or move the cable to input 4, so that it matches the patch).',
    forward: 'Signal at the box, none at the channel: the fault is the step between them. No cable, microphone or amplifier needed checking.',
    rule: 'On a digital system the input a channel listens to is a setting: check the patch before you check the cable.',
  },
  {
    id: 'wrong-bus',
    startAt: 'consoleIn',
    group: 'routing',
    title: 'Wrong output bus selected',
    symptom: '“The guitar meter is moving on the mixer, but the guitar is not in the PA.”',
    setup: 'Band channels on the console, with subgroups for drums, guitars and vocals.',
    faultAt: 'consoleOut',
    reads: reads(
      'consoleOut',
      { signal: 'none', note: 'No guitar downstream.' },
      {
        consoleIn: { signal: 'ok', note: 'Guitar channel meter healthy.' },
        consoleOut: { signal: 'none', note: 'The guitar channel is assigned to SUBGROUP 3 only. Subgroup 3’s master has no MAIN assignment — its meter moves, but the main mix never receives it.' },
        processor: { signal: 'ok', note: 'The rest of the mix passes normally.' },
        amp: { signal: 'ok', note: OK.amp },
        speaker: { signal: 'ok', note: OK.speaker },
        listener: { signal: 'ok', note: 'Everything but the guitar.' },
      },
    ),
    options: ['Its subgroup is not routed to the main mix', 'The guitar’s microphone cable is open', 'One house amplifier channel is down', 'The processor limiter is set too low'],
    correct: 0,
    why: [null, 'The guitar channel meter is moving, so its cable is bringing signal in.', 'Everything else plays through the same amplifiers.', 'A limiter would hold down the whole mix, not remove one guitar.'],
    explain: 'A channel meter shows what enters the channel, not where it goes. The bus assignment is the next station — and a subgroup with no path to the main mix is a dead end with a moving meter.',
    fix: 'Assign Subgroup 3 to the main mix (or the channel directly), and check the other subgroups.',
    forward: 'The channel meter moves, but the main mix is missing the guitar, so the fault is in the routing between them. That is where the walk led.',
    rule: 'A channel meter shows what enters the channel, not where it goes: follow its bus assignment to the main mix.',
  },
  {
    id: 'pre-post',
    startAt: 'consoleIn',
    group: 'routing',
    title: 'Pre-fader / post-fader routing error',
    symptom: '“When I pull the vocal down, the reverb stays just as loud.”',
    setup: 'Reverb on an aux send, returned into the main mix.',
    faultAt: 'consoleOut',
    reads: reads(
      'consoleOut',
      { signal: 'ok', note: 'Reverb present at the same level whatever the vocal fader does.', flags: ['wrongContent'] },
      {
        consoleIn: { signal: 'ok', note: 'Vocal channel meter healthy.' },
        consoleOut: { signal: 'ok', note: 'Pull the vocal fader to −∞: the vocal leaves the main mix, but the AUX 5 send meter holds steady. The send is tapped PRE-fader.', flags: ['wrongContent'] },
        listener: { signal: 'ok', note: 'Dry vocal gone, wet vocal still there — a reverb with no source.', flags: ['wrongContent'] },
      },
    ),
    options: ['The reverb send is tapped before the fader', 'The reverb unit’s output is too hot', 'The vocal microphone is too far away', 'The vocal’s polarity is reversed'],
    correct: 0,
    why: [null, 'An output that is too hot would make the reverb too loud, but the reverb would still drop with the vocal fader. Here it does not.', 'Mic distance changes the dry vocal too; here the dry vocal goes and the reverb stays.', 'Polarity would thin or cancel the sound; it would not keep the reverb up.'],
    explain: 'An effects send usually follows the fader so the reverb (wet) stays in proportion to the vocal (dry). Pre-fader is the usual choice for monitors, but on an effect it causes exactly this: a vocal that vanishes and leaves its reverb behind.',
    fix: 'Set the vocal’s Aux 5 send to post-fader. Check every effects send on the console the same way.',
    forward: 'Move the fader and watch the send meter. When a station ignores the control that should change it, you have found the fault.',
    rule: 'Effects sends follow the fader (post); monitor sends do not (pre). If reverb stays when the voice is faded out, check for a pre-fader send.',
  },
  {
    id: 'monitor-follows-main',
    startAt: 'consoleOut',
    labels: { consoleOut: 'Aux output', processor: 'Monitor EQ', amp: 'Monitor amp', speaker: 'Wedge', listener: 'Performer' },
    kinds: { speaker: 'wedge' },
    group: 'routing',
    title: 'Monitor changes when the main fader moves',
    symptom: '“Every time you touch the house, the wedges change.”',
    setup: 'Four wedges, each on its own monitor amplifier channel, fed from the console.',
    faultAt: 'consoleOut',
    reads: reads(
      'consoleOut',
      { signal: 'ok', note: 'Wedges follow the house.', flags: ['wrongContent'] },
      {
        consoleOut: { signal: 'ok', note: 'The output patch shows the monitor amplifier fed from MAIN L. Move the main fader: the wedge follows. Aux 1’s output is patched to nothing.', flags: ['wrongContent'] },
        processor: { signal: 'ok', note: 'The monitor EQ passes on whatever it is fed: here, the house mix.', flags: ['wrongContent'] },
        amp: { signal: 'ok', note: 'Monitor amplifier receives the house mix.' },
        speaker: { signal: 'ok', note: 'The wedge plays the audience mix.' },
        listener: { signal: 'ok', note: 'Performers hear the house, at the house level, never their own balance.', flags: ['wrongContent'] },
      },
    ),
    options: ['The wedge amp is fed from a main output', 'The monitor sends are post-fader', 'Feedback building in the wedge', 'The band DCA is being moved'],
    correct: 0,
    why: [null, 'Post-fader sends follow each CHANNEL fader; these wedges follow the MAIN fader, which no send does.', 'Feedback rings; it does not follow the house fader.', 'A DCA moves channel faders, and a pre-fader wedge send ignores it.'],
    explain: 'Monitors must come from a bus the house fader does not control. A wedge fed from the main output can never be a monitor mix; it is the audience mix on the floor.',
    fix: 'Patch the monitor amplifier from Aux 1, build the wedge mix on pre-fader sends, and leave the main outputs to the house.',
    forward: 'The symptom names the control, the main fader; the walk found the station where that fader should no longer have mattered, but still did.',
    rule: 'A monitor mix comes from its own bus, never from the main outputs the house fader controls.',
  },
  {
    id: 'vocals-in-subs',
    startAt: 'consoleOut',
    group: 'routing',
    title: 'Vocals coming out of the subwoofer',
    symptom: '“The vocal sounds boomy and thick — you can hear it coming from the subs.”',
    setup: 'Aux-fed subs: the console decides which channels the subs get.',
    faultAt: 'consoleOut',
    reads: reads(
      'consoleOut',
      { signal: 'ok', note: 'The low part of the voice is in the sub feed.', flags: ['wrongContent'] },
      {
        consoleOut: { signal: 'ok', note: 'The AUX 6 SUB send on the LEAD VOCAL channel reads 0 dB. It should be off — the sub send is for low sources such as kick, bass, floor tom and keys.', flags: ['wrongContent'] },
        processor: { signal: 'ok', note: 'Crossover correct at 100 Hz; the subs are simply being sent a vocal.' },
        speaker: { signal: 'ok', note: 'Vocal low end audible from the subs.', flags: ['wrongContent'] },
        listener: { signal: 'ok', note: 'Thick, boomy vocal, with a low thump on every P and B sound.', flags: ['wrongContent'] },
      },
    ),
    options: ['The vocal is sent to the sub aux', 'The crossover is set too high', 'The subwoofer polarity is reversed', 'The sub amplifier is clipping'],
    correct: 0,
    why: [null, 'With aux-fed subs the crossover does not choose what reaches them; look at the sends.', 'Reversed polarity makes the low end thinner; it does not add a vocal.', 'Clipping adds distortion; it does not put a vocal into the subs.'],
    explain: 'Aux-fed subs give you the choice of what reaches them — which means one accidental send can put a vocal in the subs even when the crossover is right. The fault is in the send.',
    fix: 'Turn the vocal’s Aux 6 send off, then walk every channel: only the sources with real low-frequency content feed the subs.',
    forward: 'The processor was checked and cleared in one probe; the fault was one station earlier, at the console send.',
    rule: 'On aux-fed subs the send decides what reaches them: only sources with real low end belong there.',
  },

  /* ── TIME, POLARITY, CROSSOVER ──────────────────────────────────────── */
  {
    id: 'polarity',
    startAt: 'consoleOut',
    // SS-09: the amplifiers inside the two tops and the tops themselves read
    // as two different stations, not two "powered cabinets".
    labels: { amp: 'Amps inside the tops', speaker: 'Powered tops' },
    kinds: { amp: 'amp', speaker: 'poweredSpeaker' },
    group: 'time',
    title: 'Reversed polarity',
    symptom: '“Each side alone sounds full. Both together, the bass disappears in the middle.”',
    setup: 'Two powered tops, left and right, each on its own signal cable.',
    faultAt: 'speaker',
    reads: reads(
      'speaker',
      { signal: 'ok', note: 'Thin in the center.', flags: ['polarity'] },
      {
        consoleOut: { signal: 'ok', note: 'Main L and R meters equal and healthy.' },
        processor: { signal: 'ok', note: 'Left and right outputs identical; polarity buttons both normal.' },
        amp: { signal: 'ok', note: 'The amplifiers built into the two tops: signal lights on both, no clip or protect light, both alike.' },
        speaker: { signal: 'ok', note: 'Each cabinet alone is full. Both together: the low end cancels on the center line. Flip the polarity of ONE cabinet: it returns. On the tester, the right cabinet’s cable shows pins 2 and 3 reversed.', flags: ['polarity'] },
        listener: { signal: 'ok', note: 'Hollow and thin down the middle; fuller off to either side.', flags: ['polarity'] },
      },
    ),
    options: ['The signal cable to one powered top has pins 2 and 3 swapped', 'The crossover is set wrong in the processor', 'A delay is set on one side only', 'An amplifier inside a top is clipping'],
    correct: 0,
    why: [null, 'A crossover fault would show on each box alone, and each alone sounds full.', 'A delay smears or echoes; this loss happens only on the center line.', 'Clipping is distortion from one box alone; this appears only when both play.'],
    explain: 'Two sources in opposite polarity cancel where they arrive together — the center — and mostly at low frequencies, where the wavelengths are long enough to cancel over a wide area of the audience. Every electrical station reads normal because a reversed cable still carries a normal signal, only upside down. The walk finds it at the loudspeaker station; the cable INTO the right cabinet is the cause — which is why the fix is the cable, not the box.',
    fix: 'Replace or re-terminate the cable. Test every cable in the case for pin order before it goes out again.',
    forward: 'Every reading was healthy until the two loudspeakers were compared to EACH OTHER. Some faults live between stations, not in one — the walk still finds them, at the end.',
    rule: 'Two boxes that sound full alone and thin together have opposite polarity: test the cables for pin order.',
  },
  {
    id: 'crossover',
    startAt: 'consoleOut',
    group: 'time',
    title: 'Incorrect crossover',
    symptom: '“The subs are muddy and you can hear vocals in them. The tops sound thin.”',
    setup: 'Crossover-fed subs: the processor splits the lows to the subs and the rest to the tops.',
    faultAt: 'processor',
    reads: reads(
      'processor',
      { signal: 'ok', note: 'Wrong content in each band.', flags: ['wrongContent'] },
      {
        consoleOut: { signal: 'ok', note: 'The main mix is correct; no vocal on any sub send — the subs are crossover-fed.' },
        processor: { signal: 'ok', note: 'The LOW/HIGH crossover reads 400 Hz. Everything below that goes to the subwoofers, including the lower part of the vocals, guitars and snare; the tops receive nothing beneath 400 Hz.', flags: ['wrongContent'] },
        speaker: { signal: 'ok', note: 'Subs play mids; tops have no body.', flags: ['wrongContent'] },
        listener: { signal: 'ok', note: 'Vocals from the floor; thin, hollow tops.', flags: ['wrongContent'] },
      },
    ),
    options: ['The processor crossover is set too high', 'The subwoofer polarity is reversed', 'A vocal send is feeding the subs', 'The sub amplifier is clipping'],
    correct: 0,
    why: [null, 'Reversed polarity thins the low end; it does not put vocals in the subs or thin the tops.', 'The console output showed no vocal on any sub send; these subs are fed by the crossover.', 'Clipping adds distortion; it does not move the vocals into the subs.'],
    explain: 'With crossover-fed subs, the console has no sub send — only the crossover decides what goes where. The processor reading shows the problem: at 400 Hz, the lower part of the vocals and much of the music go to the subwoofers.',
    fix: 'Set the crossover for these cabinets (typically 80–120 Hz), then re-check level and alignment between subs and tops.',
    forward: 'The console sends were checked first, and no vocal was going to the subs. That one step pointed to the processor.',
    rule: 'With crossover-fed subs, only the crossover decides what goes where: set it for these cabinets first.',
  },
  {
    id: 'delay-time',
    startAt: 'consoleOut',
    group: 'time',
    title: 'Delay loudspeaker arriving too early',
    symptom: '“Under the delay towers everything sounds smeared, like a slap echo.”',
    setup: 'Outdoor system: mains at the stage, delay towers 30 m out in the crowd, all fed from the processor.',
    faultAt: 'processor',
    reads: reads(
      'processor',
      { signal: 'ok', note: 'Two arrivals, far apart.', flags: ['early'] },
      {
        consoleOut: { signal: 'ok', note: 'Main mix healthy.' },
        processor: { signal: 'ok', note: 'The DELAY outputs read 0.0 ms. The delay towers stand 30 m nearer the back rows than the mains — their sound arrives about 87 ms before the mains at 20 °C.', flags: ['early'] },
        amp: { signal: 'ok', note: OK.amp },
        speaker: { signal: 'ok', note: 'Delay cabinets play the same signal as the mains, undelayed.', flags: ['early'] },
        listener: { signal: 'ok', note: 'Two distinct arrivals; the delays first, the mains 87 ms later — a clear echo.', flags: ['early'] },
      },
    ),
    options: ['The delay outputs are not delayed', 'The mains are reversed in polarity', 'The delay amplifier is clipping', 'The tower crossover is set wrong'],
    correct: 0,
    why: [null, 'Reversed polarity cancels low end; it does not make a slap echo.', 'Clipping is harshness on loud passages, not an echo.', 'A crossover changes which sounds go where, not when they arrive.'],
    explain: 'A delay loudspeaker exists to arrive WITH the mains. Sound needs roughly 2.9 ms per meter, so 30 m is about 87 ms; with 0 ms set, the delay towers lead by that much and the ear hears two events. Many engineers then add a few milliseconds more so the mains stay the perceived source.',
    fix: 'Set the delay outputs to the distance-derived time (the app’s Delay from Distance calculator gives the exact figure for the day’s temperature), then verify by measurement and by ear.',
    forward: 'Level was fine everywhere; TIME was wrong at one station. The processor is where time is set, and its display gave the answer.',
    rule: 'A delay loudspeaker must wait for the sound from the stage: about 2.9 ms for every meter between them.',
  },

  /* ── DIGITAL, NETWORK, FEEDBACK ─────────────────────────────────────── */
  {
    id: 'clocking',
    startAt: 'stagebox',
    group: 'digital',
    title: 'Digital clocking problem',
    symptom: '“Clicks and pops, every few seconds, on every channel at once.”',
    setup: 'Digital stagebox on a network link to a digital console.',
    faultAt: 'consoleIn',
    reads: reads(
      'consoleIn',
      { signal: 'ok', note: 'Periodic clicks on everything.', flags: ['clicks'] },
      {
        stagebox: { signal: 'ok', note: 'Input LEDs normal. The box reports CLOCK: MASTER.' },
        consoleIn: { signal: 'ok', note: 'Every channel clicks at the same instant. The console’s clock page reads INTERNAL — two masters, and the receiver slips a sample whenever they drift apart.', flags: ['clicks'] },
        listener: { signal: 'ok', note: 'A tick through the whole mix every few seconds.', flags: ['clicks'] },
      },
    ),
    options: ['A digital clock mismatch', 'A bad microphone cable', 'A ground loop in the system', 'Feedback from a wedge'],
    correct: 0,
    why: [null, 'A bad cable affects one channel; these clicks hit every channel at the same instant.', 'A ground loop hums steadily; it does not click.', 'Feedback rings and grows; it does not click every few seconds.'],
    explain: 'One bad cable affects one channel; a clock fault affects every channel at once, at the same instant. The classic cause is two devices that are both set as master.',
    fix: 'Choose ONE clock master — on a proprietary link usually the console — and set every other device to follow it. On Dante or AES67 the network ELECTS the master, even when more than one device is set as preferred. The usual mistake there is a device set to its own INTERNAL clock instead of the network. Confirm the sample rates match.',
    forward: 'Every channel together means the fault is where the channels first share a clock — the console’s digital input, not any microphone.',
    rule: 'Clicks on every channel at the same instant are a clock fault: one master, and every other device follows it.',
  },
  {
    id: 'network',
    startAt: 'stagebox',
    group: 'digital',
    title: 'Network audio interruption',
    symptom: '“The whole PA drops out for a second, then comes back.”',
    setup: 'One network cable from the stagebox to the console carries every input.',
    faultAt: 'stagebox',
    reads: reads(
      'stagebox',
      { signal: 'ok', note: 'Everything drops together.', flags: ['dropout'] },
      {
        stagebox: { signal: 'ok', note: 'The network cable runs through a doorway. When the door moves, the LINK LED blinks off and every input drops together. The cable is crushed at the hinge — and the switch has Energy-Efficient Ethernet enabled, which idles the port between packets and can cause clock trouble and dropouts.', flags: ['dropout'] },
        consoleIn: { signal: 'ok', note: 'Every channel vanishes and returns as one.', flags: ['dropout'] },
        listener: { signal: 'ok', note: 'A second of silence, then the show returns.', flags: ['dropout'] },
      },
    ),
    options: ['The stagebox network link is failing', 'One microphone cable is intermittent', 'The amplifier is going into protect', 'The processor limiter is holding the level down'],
    correct: 0,
    why: [null, 'One microphone cable would drop one channel; here every input drops together.', 'An amplifier in protect would not cut the console’s own meters; look at where the drop starts.', 'A limiter holds level down; it does not cut the sound for a second.'],
    explain: 'All inputs dropping as one is a transport fault, not a channel fault. On a networked system the transport is a single cable and whatever it passes through — and a door hinge is where cables die.',
    fix: 'Re-route the cable clear of the door with strain relief, use a switch with Energy-Efficient Ethernet disabled and QoS (quality of service) set for audio, and run the redundant second link if the system supports it.',
    forward: 'The stagebox is the first station where all channels share one path. Its LINK light told the story before a single cable was swapped.',
    rule: 'When every input drops at once, the fault is in the transport: one network cable and everything it passes through.',
  },
  {
    id: 'feedback',
    startAt: 'consoleIn',
    labels: { consoleOut: 'Aux output', processor: 'Monitor EQ', amp: 'Monitor amp', speaker: 'Wedge', listener: 'Performer' },
    kinds: { speaker: 'wedge' },
    group: 'digital',
    title: 'Feedback appears during soundcheck',
    symptom: '“A ring starts every time the singer’s wedge comes up.”',
    setup: 'Vocal microphone with a cardioid pattern; the singer’s wedge sits in front of the riser.',
    faultAt: 'speaker',
    reads: reads(
      'speaker',
      { signal: 'hot', note: 'A rising ring.', flags: ['feedback'] },
      {
        consoleIn: { signal: 'ok', note: 'Vocal preamp gain sensible; no clipping.' },
        consoleOut: { signal: 'ok', note: 'Aux 1 send on the vocal at +6 dB — hotter than anything else in that mix.' },
        processor: { signal: 'ok', note: 'The graphic EQ on aux 1 is flat: nothing is cut yet, so the send passes through unchanged.' },
        amp: { signal: 'ok', note: 'Monitor amplifier clean.' },
        speaker: { signal: 'hot', note: 'The wedge sits ON-AXIS, firing into the capsule’s most sensitive angle. Raise the send: a 2.5 kHz ring builds until it howls.', flags: ['feedback'] },
        listener: { signal: 'hot', note: 'Everyone hears the ring before the singer hears the wedge.', flags: ['feedback'] },
      },
    ),
    options: ['Feedback: the wedge points into the mic', 'A faulty cable to the wedge', 'A digital clock error at the console', 'A ground loop on the wedge amp'],
    correct: 0,
    why: [null, 'A faulty cable crackles or cuts out; it does not build a ring as the send comes up.', 'A clock error clicks on every channel; it does not ring.', 'A ground loop hums all the time, whatever the send is set to.'],
    explain: 'Feedback is a loop, not one bad part: the sound goes from the microphone to the console, to the wedge, and back into the microphone. Gain-before-feedback is lost first to placement, when the wedge sits in the angle where the microphone is most sensitive, and then to level. Fix the placement before you reach for any equalizer.',
    fix: 'Move the wedge into the microphone’s null. The null is directly behind a cardioid, and about 110–125° off-axis for a super- or hypercardioid, which has a small rear lobe. Then lower the send. Last, find the ringing frequency on the analyzer and apply a narrow cut.',
    forward: 'The electrical stations were all clean; the fault was ACOUSTIC, at the wedge, where the loudspeaker meets the microphone again.',
    rule: 'Feedback is a loop: fix it with placement first, then level, and only last with an equalizer.',
  },
];

export function faultCase(id: string): FaultCase {
  const f = FAULTS.find((x) => x.id === id);
  if (!f) throw new Error(`Unknown fault: ${id}`);
  return f;
}

export function faultsInGroup(group: FaultGroup): FaultCase[] {
  return FAULTS.filter((f) => f.group === group);
}

/* ── grading ─────────────────────────────────────────────────────────────── */

/** Was every probe at or after the one before it? Re-probing the same
 *  station is allowed; jumping back is not a forward walk. */
export function isForwardWalk(probes: readonly Station[]): boolean {
  let last = -1;
  for (const p of probes) {
    const i = STATION_ORDER.indexOf(p);
    if (i < last) return false;
    last = i;
  }
  return true;
}

/** The first station whose reading is not healthy — the fault station, or
 *  the first station where the fault becomes visible. */
export function firstAbnormal(c: FaultCase): Station {
  for (const s of STATION_ORDER) {
    const r = c.reads[s];
    if (r.signal !== 'ok' || (r.flags && r.flags.length > 0)) return s;
  }
  return c.faultAt;
}

/** Probes a disciplined forward walk needs: from the station the symptom
 *  leaves in doubt (`startAt`) to the fault station, inclusive. */
export function minimalProbes(c: FaultCase): number {
  return STATION_ORDER.indexOf(c.faultAt) - STATION_ORDER.indexOf(c.startAt) + 1;
}

export function stationLabelFor(c: FaultCase, s: Station, fallback: string): string {
  return c.labels?.[s] ?? fallback;
}

export type AttemptGrade = {
  correct: boolean;
  forward: boolean;
  /** Probed the fault station before answering. */
  sawFault: boolean;
  probes: number;
  minimal: number;
};

/** Was the walk forward AND did it start where the symptom says to AND did
 *  it reach the fault station? A probe before `startAt` is not wrong, just
 *  wasted; only a backward jump breaks the discipline. An empty walk, or one
 *  that skips `startAt` or never reads the fault, is not a walk at all
 *  (bug hunt 2026-09-29: `isForwardWalk([])` is vacuously true, so a case
 *  guessed with zero probes was banked as source-forward). */
export function isDisciplinedWalk(c: FaultCase, probes: readonly Station[]): boolean {
  return probes.length > 0 && isForwardWalk(probes) && probes.includes(c.startAt) && probes.includes(c.faultAt);
}

export function gradeAttempt(c: FaultCase, probes: readonly Station[], pick: number): AttemptGrade {
  return {
    correct: pick === c.correct,
    forward: isDisciplinedWalk(c, probes),
    sawFault: probes.includes(c.faultAt),
    probes: probes.length,
    minimal: minimalProbes(c),
  };
}
