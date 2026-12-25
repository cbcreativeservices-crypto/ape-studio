/**
 * Workspaces — Digital Audio, ADVANCED TIER (owner buildout 2026-08-07):
 * Clock Drift · Network-Audio Bandwidth · Timecode · FIR Filter Length ·
 * Convolution Resources. Section 'digital'. Same pattern as wave.ts.
 */
import type { Workspace } from '../calcTypes';
import { CALC_LIMITS, DB_PER_BIT, NET_BIT_DEPTH_OUTSIDE_LIMIT, FULL_SCALE_SINE_DB, fmt, fmtCount, fmtSamples, snapWhole } from '../calcUnits';

/** 0 ppm is two clocks that match exactly (audit R2, 2026-10-23): it printed
 *  "TIME PER 1-SAMPLE SLIP — ms" beside "must be greater than zero". */
const NEVER_SLIPS = 'With 0 ppm the clocks match exactly, so no samples ever slip.';
const BUDGET_NEVER_USED = 'Never — with 0 ppm the clocks match exactly, so the slip budget is never used up.';

/** The SMPTE timecode frame rates (non-drop and the 1000/1001 rates). A frame
 *  label HH:MM:SS:FF needs one of them (audit R2, 2026-10-23: 9000 frames at
 *  12.5 fps read TOTAL TIME 720 s beside a 00:11:32:04 table). The high frame
 *  rates of SMPTE ST 12-3 (72, 96, 100, 119.88 and 120) count too (calc audit
 *  R2 K08, owner GO 2026-11-27). */
const TC_RATES = [24000 / 1001, 24, 25, 30000 / 1001, 30, 48000 / 1001, 48, 50, 60000 / 1001, 60, 72, 96, 100, 120000 / 1001, 120];
/** The rates as people write them: 23.976, 24, 25, 29.97 … 119.88, 120. */
const TC_RATE_LIST = TC_RATES.map((r) => fmt(r, 5));
const tcRateRefusal = (fps: number): string | null =>
  TC_RATES.some((r) => Math.abs(fps - r) < 0.005)
    ? null
    : `Timecode needs a standard frame rate — ${TC_RATE_LIST.slice(0, -1).join(', ')} or ${TC_RATE_LIST[TC_RATE_LIST.length - 1]} fps. ${fmt(fps, 6)} fps has no HH:MM:SS:FF labels.`;
/** One hour at 29.97 is 3599.9964 s: it reads 3600 s above 3599 whole seconds
 *  (audit R6, 2026-12-10). The rounding stays (owner 2026-11-28, K12); a step
 *  says why the two differ. */
const tcRoundedUp = (totS: number): string[] => {
  const whole = Math.floor(snapWhole(totS));
  return fmt(totS) === fmt(whole + 1) && fmt(whole) !== fmt(whole + 1)
    ? [`The ${fmt(totS)} s above is rounded up. WHOLE SECONDS reads ${fmt(whole)} because the last second is not finished.`]
    : [];
};
/** The exact standard rate a typed fps stands for (calc audit R3 K13, owner GO
 *  2026-11-29): the refusal accepts the shorthand 23.98 as 24000/1001 and
 *  47.95 as 48000/1001, so the math must use that exact rate, not the typed
 *  label — 86 400 frames at 23.98 is 3603.6 s, the same as at 23.976. */
const tcExactRate = (fps: number): number => TC_RATES.find((r) => Math.abs(fps - r) < 0.005) ?? fps;
/** "23.976 fps" — plus "(the exact 24000/1001 rate for 23.98)" when the typed
 *  shorthand differs from the exact rate the math uses. */
const tcRateText = (fps: number): string => {
  const r = tcExactRate(fps);
  if (fmt(r, 6) === fmt(fps, 6)) return `${fmt(r, 6)} fps`;
  return `${fmt(r, 6)} fps (the exact ${Math.round(r * 1001)}/1001 rate for ${fmt(fps, 6)})`;
};

/** TPDF dither (the standard choice) adds twice the quantization noise power:
 *  10·log10(3) = 4.77 dB more noise (Lipshitz, Wannamaker & Vanderkooy, JAES
 *  1992). A properly dithered converter's ideal SNR is therefore 6.02·N − 3.01. */
/** A level count of 10 million or more, written out for a reader: "16,777,216 levels (about 16.8 million)". Null below 1e7 or past exact integers. */
function levelsInWords(x: number): string | null {
  if (!(x >= 1e7) || x > Number.MAX_SAFE_INTEGER) return null;
  const grouped = String(x).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const approx = x >= 1e9 ? `about ${(x / 1e9).toFixed(1)} billion` : `about ${(x / 1e6).toFixed(1)} million`;
  return `${grouped} levels (${approx})`;
}
const TPDF_NOISE_DB = 10 * Math.log10(3);

/** Audio bytes one standard Ethernet packet can carry: a 1500-byte MTU less
 *  the IP (20), UDP (8) and RTP (12) headers. AES67 lists ~10 channels of
 *  48 kHz / 24-bit at 1 ms as the most one packet holds (fact audit R2, F089179). */
const MAX_AUDIO_PER_PACKET = 1460;
/** Packets for one packet time: the audio is split into packets of at most
 *  MAX_AUDIO_PER_PACKET bytes, each carrying ~78 B of header on the wire. */
function netPackets(channels: number, sr: number, bitdepth: number, packetS: number) {
  const spp = sr * packetS;
  const audio = spp * channels * (bitdepth / 8);
  const pkts = Math.max(1, Math.ceil(snapWhole(audio / MAX_AUDIO_PER_PACKET)));
  const pps = pkts / packetS;
  const wireBps = ((audio + pkts * 78) * 8) / packetS;
  return { spp, audio, pkts, pps, wireBps };
}

/** A transition band must fit below Nyquist: the passband edge, the stopband
 *  edge and the band between all lie in 0 … fs/2. */
const firTransitionTooWide = (sr: number, trans: number): string | null =>
  trans >= sr / 2
    ? `A ${fmt(trans)} Hz transition band cannot fit in a ${fmt(sr)} Hz system — everything a digital filter does happens between 0 Hz and half the sample rate (${fmt(sr / 2)} Hz). Enter a transition narrower than ${fmt(sr / 2)} Hz.`
    : null;

const n = (v: number | number[]) => (typeof v === 'number' ? v : v[0] ?? NaN);

/** HH:MM:SS:FF non-drop label of a frame count at a whole frame rate (the same
 *  arithmetic as the timecode table). */
function tcLabel(frames: number, fpsInt: number): string {
  if (!(fpsInt > 0) || !Number.isFinite(frames)) return '—';
  // Whole-number arithmetic with %, so no rounding call is needed (P17 ratchet).
  const ff = frames % fpsInt;
  const totS = (frames - ff) / fpsInt;
  const ss = totS % 60;
  const mm = ((totS % 3600) - ss) / 60;
  const hh = (totS - (totS % 3600)) / 3600;
  const p2 = (x: number) => String(x).padStart(2, '0');
  return `${p2(hh)}:${p2(mm)}:${p2(ss)}:${p2(ff)}`;
}

const CLOCKDRIFT: Workspace = {
  id: 'clockdrift',
  name: 'Clock Drift',
  tagline: 'ppm error → sample slip over time',
  section: 'digital',
  reportPrefix: 'CLK',
  intro:
    'Two digital devices never run at exactly the same rate unless they share a clock. A tiny ' +
    'frequency error — measured in parts per million (ppm) — slowly pushes the two devices out of step and eventually causes a ' +
    'click or a dropout. The number of samples they drift apart is called the slip. Enter the sample rate, the clock error, and a duration to see the slip.',
  whyItMatters:
    'This is why word clock, AES sync, and PTP (Precision Time Protocol) exist. An unsynced digital link that "sounds fine" ' +
    'for a minute can tick or glitch over a long session as the two clocks drift apart. Knowing the drift ' +
    'rate tells you how tight your sync has to be.',
  example:
    'At 48 kHz with a 50 ppm error: drift = 50×10⁻⁶, so samples slip at 48000×50×10⁻⁶ ≈ 2.4 samples per ' +
    'second — a full sample about every 0.42 s, and ≈ 8640 samples (180 ms) adrift over an hour.',
  mistakes: [
    'Assuming "same sample rate" means "same clock" — two devices both set to 48 kHz still run at slightly different rates (parts per million apart) unless one follows the other’s clock.',
    'Ignoring drift on long recordings — the error is cumulative, so a drift rate that seems tiny adds up to an audible slip over time.',
    'Confusing ppm of frequency with the timing error — ppm is a fixed rate, but the timing error grows with the elapsed time, and the sample slip grows with the sample rate as well.',
  ],
  warnings:
    'Ideal constant-offset model: sample slip = sample rate × (ppm×10⁻⁶) × time; time error = ' +
    '(ppm×10⁻⁶) × time. Real clocks also jitter and wander; this is the steady-state drift only.',
  glossary: ['Sample Rate', 'Word Clock', 'Jitter', 'Synchronization'],
  fields: [
    { key: 'sr', name: 'SAMPLE RATE', quantity: 'samplerate', defaultUnit: 'srkhz', placeholder: '48', help: 'Sample rate of the digital link.', positive: true, warn: { test: (x) => x <= 0, msg: 'Sample rate must be greater than zero.' } },
    // 0 ppm is a real answer ("never slips"), so no zero warning (audit R2).
    { key: 'ppm', name: 'CLOCK ERROR (ppm)', quantity: 'number', nonNegative: true, placeholder: '50', help: 'Frequency error in parts per million between the two clocks (0 = locked to the same clock).' },
    { key: 'dur', name: 'DURATION', quantity: 'time', meaning: 'time:duration', defaultUnit: 'min', placeholder: '60', help: 'How long the two devices run unsynced.', positive: true, warn: { test: (x) => x <= 0, msg: 'Duration must be greater than zero.' } },
    { key: 'maxSlip', name: 'SLIP BUDGET', quantity: 'samples', placeholder: '1', help: 'How many samples of slip you can tolerate before it matters.', positive: true, warn: { test: (x) => x <= 0, msg: 'Slip budget must be greater than zero.' } },
  ],
  functions: [
    {
      key: 'slip',
      name: 'Sample slip over a duration',
      inputs: ['sr', 'ppm', 'dur'],
      formula: 'slip = SR · (ppm×10⁻⁶) · t',
      plainFormula:
        'The samples slipped equal the sample rate times the clock error in parts per million (times ten to the minus six), times the elapsed time.',
      explain:
        'Two digital devices never run at exactly the same rate unless they share a clock. A tiny frequency error, measured in parts per million, slowly pushes them out of step until it causes a click or a dropout. This gives the samples slipped, the timing error, and how often a whole sample is lost; this slip adds up over time, which is why word clock and PTP (Precision Time Protocol) exist.',
      keySymbols: ['·', '×', 'x⁻¹'],
      compute: (v) => {
        const drift = n(v.ppm) * 1e-6;
        const slip = n(v.sr) * drift * n(v.dur);
        return [
          { label: 'SAMPLES SLIPPED', value: slip, quantity: 'samples', meaning: 'samples:slip' },
          { label: 'TIME ERROR', value: drift * n(v.dur), quantity: 'time', meaning: 'time:drift' },
          drift === 0
            ? { label: 'TIME PER 1-SAMPLE SLIP', text: `Never. ${NEVER_SLIPS}` }
            : { label: 'TIME PER 1-SAMPLE SLIP', value: 1 / (n(v.sr) * drift), quantity: 'time', chainable: false },
        ];
      },
      steps: (v) => {
        const drift = n(v.ppm) * 1e-6;
        const slip = n(v.sr) * drift * n(v.dur);
        if (drift === 0) return [NEVER_SLIPS];
        return [
          `Drift fraction = ${fmt(n(v.ppm))} ppm = ${fmt(drift)}.`,
          `Slip = ${fmt(n(v.sr))} × ${fmt(drift)} × ${fmt(n(v.dur))} s = ${fmt(slip)} samples.`,
          `That is one sample every ${fmt(1 / (n(v.sr) * drift))} s; timing error = ${fmt(drift * n(v.dur) * 1000)} ms over the run.`,
        ];
      },
    },
    {
      key: 'untilSlip',
      name: 'Time until the slip budget is used up (reverse)',
      inputs: ['sr', 'ppm', 'maxSlip'],
      formula: 't = slip / (SR · ppm×10⁻⁶)',
      plainFormula:
        'The time to reach the slip budget equals the number of samples of slip divided by the product of the sample rate and the clock error in parts per million (times ten to the minus six).',
      explain:
        'The reverse: how long two unsynced clocks can run before the drift uses up the number of samples you can tolerate. A higher sample rate or a larger ppm error uses up the budget sooner, so this time is the practical measure of how tight your sync must be.',
      keySymbols: ['/', '·', '×', 'x⁻¹'],
      compute: (v) => {
        const drift = n(v.ppm) * 1e-6;
        if (drift === 0) return [{ label: 'TIME TO REACH SLIP BUDGET', text: BUDGET_NEVER_USED }];
        return [{ label: 'TIME TO REACH SLIP BUDGET', value: n(v.maxSlip) / (n(v.sr) * drift), quantity: 'time', meaning: 'time:duration' }];
      },
      steps: (v) => {
        const drift = n(v.ppm) * 1e-6;
        if (drift === 0) return [BUDGET_NEVER_USED];
        const t = n(v.maxSlip) / (n(v.sr) * drift);
        return [
          `t = ${fmt(n(v.maxSlip))} sample${n(v.maxSlip) === 1 ? '' : 's'} ÷ (${fmt(n(v.sr))} × ${fmt(drift)}) = ${fmt(t)} s (${fmt(t / 60)} min).`,
          `After this long, the two unsynced clocks have drifted by your ${fmt(n(v.maxSlip))}-sample budget.`,
        ];
      },
    },
  ],
};

const NETAUDIO: Workspace = {
  id: 'netaudio',
  name: 'Network-Audio Bandwidth',
  tagline: 'Channels × rate × depth → data on the wire',
  section: 'digital',
  reportPrefix: 'NET',
  intro:
    'Network audio (Dante and AES67 over IP, or AVB straight on Ethernet) turns channels into packets. The raw payload is simply ' +
    'channels × sample rate × bit depth, but the wire also carries packet headers many times a ' +
    'second. This workspace gives both the raw rate and a realistic on-the-wire estimate.',
  whyItMatters:
    'It tells you whether a switch port, a link, or a cable run has the headroom for your channel ' +
    'count — and shows why tiny packet times (low latency) cost bandwidth in header overhead. ' +
    'Undersize the link and you get dropouts under load.',
  example:
    '64 channels at 48 kHz / 24-bit: raw = 64×48000×24 ≈ 73.7 Mbit/s. At a 1 ms packet time that is ' +
    '48 samples per channel, ≈ 9.2 kB of audio every ms. One standard Ethernet packet carries at most ~1460 B ' +
    'of audio, so that takes at least 7 packets every ms (7000 packets/s), each with ~78 bytes of header.',
  mistakes: [
    'Sizing the link for the raw audio rate only — at low latency, the headers on every packet add a lot of extra data on top.',
    'Forgetting bandwidth is per DIRECTION — a full-duplex link carries its full rate each way, so check the sending and the receiving traffic against the link separately; do not add them.',
    'Running audio and control/other traffic on a switch with no QoS (traffic priority) and hoping the other traffic stays light — audio over IP (AoIP) needs QoS and headroom.',
  ],
  warnings:
    'Raw rate = channels × sample rate × bit depth. Wire estimate adds ~78 bytes/packet (Ethernet ' +
    '+ IP + UDP + RTP + preamble + inter-frame gap). Real Dante/AES67 overhead varies with format ' +
    'and switch; treat the wire figure as an estimate.',
  glossary: ['Sample Rate', 'Bit Depth', 'Bandwidth', 'Latency', 'Packet'],
  fields: [
    { key: 'channels', name: 'CHANNELS', quantity: 'number', nonNegative: true, integer: true, placeholder: '64', help: 'Number of audio channels in one direction.', positive: true, warn: { test: (x) => x <= 0, msg: 'Channels must be greater than zero.' } },
    { key: 'sr', name: 'SAMPLE RATE', quantity: 'samplerate', defaultUnit: 'srkhz', placeholder: '48', help: 'Sample rate of each channel.', positive: true, warn: { test: (x) => x <= 0, msg: 'Sample rate must be greater than zero.' } },
    // A real range (rulings fix 2026-12-02, toddler H4): 91 bits computed a
    // confident data rate for a format no network carries (calcUnits netBitDepth).
    { key: 'bitdepth', name: 'BIT DEPTH', quantity: 'bitdepth', integer: true, range: CALC_LIMITS.netBitDepth, rangeMsg: NET_BIT_DEPTH_OUTSIDE_LIMIT, placeholder: '24', help: 'Bits per sample carried on the wire — 16, 24 or 32 (24 is the usual choice).', positive: true, warn: { test: (x) => x <= 0, msg: 'Bit depth must be greater than zero.' } },
    { key: 'packetms', name: 'PACKET TIME', quantity: 'time', defaultUnit: 'ms', placeholder: '1', help: 'Audio time carried per packet — smaller = lower latency, more overhead.', positive: true, warn: { test: (x) => x <= 0, msg: 'Packet time must be greater than zero.' } },
  ],
  functions: [
    {
      key: 'bandwidth',
      name: 'Raw audio data rate',
      inputs: ['channels', 'sr', 'bitdepth'],
      formula: 'rate = channels × sample rate × bit depth',
      plainFormula: 'The raw data rate equals the number of channels times the sample rate times the bit depth.',
      explain:
        'Audio-over-IP turns channels into data. The raw payload is simply channels times sample rate times bit depth — the bits per second a stream carries in one direction before any packet overhead. If the same channels also run the other way, that direction needs this rate too.',
      keySymbols: ['×'],
      compute: (v) => {
        const raw = n(v.channels) * n(v.sr) * n(v.bitdepth);
        return [
          { label: 'RAW DATA RATE', value: raw, quantity: 'datarate', unit: 'mbps' },
          { label: 'PER-CHANNEL RATE', value: n(v.sr) * n(v.bitdepth), quantity: 'datarate', unit: 'mbps', chainable: false },
          // A RATE, in MB/s (audit R2, 2026-10-23): it printed "9.216 MB".
          { label: 'RAW BYTES PER SECOND', value: raw, quantity: 'datarate', unit: 'mbyteps', chainable: false },
        ];
      },
      steps: (v) => {
        const raw = n(v.channels) * n(v.sr) * n(v.bitdepth);
        return [
          `Raw = ${fmtCount(n(v.channels))} ch × ${fmt(n(v.sr))} Hz × ${fmtCount(n(v.bitdepth))} bit = ${fmt(raw / 1e6)} Mbit/s.`,
          `That is one direction; if the same channels also run the other way, that direction needs it too.`,
        ];
      },
    },
    {
      key: 'packetize',
      name: 'Packets & on-the-wire rate',
      primaryResultLabel: 'ON-THE-WIRE RATE',
      inputs: ['channels', 'sr', 'bitdepth', 'packetms'],
      formula: 'packets = ⌈audio ÷ ~1460 B⌉; wire = (audio + packets × ~78 B) × 8 ÷ packet time',
      plainFormula:
        'The audio for one packet time is split into packets of at most about 1460 bytes each. The on-the-wire rate equals that audio plus about 78 bytes of header for every packet, times eight bits per byte, divided by the packet time.',
      explain:
        'The wire carries packet headers many times a second on top of the audio. One standard Ethernet packet holds only about 1460 bytes of audio, so a large channel count needs several packets every packet time. Smaller packet times mean lower latency but more packets — and more header overhead. This estimates the realistic on-the-wire rate, showing why very low latency costs bandwidth.',
      keySymbols: ['×', '/'],
      note: 'Header estimate 78 B/packet (Ethernet+IP+UDP+RTP + preamble + inter-frame gap). Up to ~1460 B of audio per packet (a 1500-byte packet less its IP, UDP and RTP headers). Real systems split channels into several smaller streams, each sending its own packets, so treat the packet count as a minimum.',
      compute: (v) => {
        const p = netPackets(n(v.channels), n(v.sr), n(v.bitdepth), n(v.packetms));
        return [
          { label: 'SAMPLES PER PACKET', value: p.spp, quantity: 'samples', chainable: false },
          { label: 'AUDIO PER PACKET TIME', value: p.audio, quantity: 'datasize', unit: 'kb', chainable: false },
          { label: 'PACKETS PER PACKET TIME', value: p.pkts, quantity: 'number', chainable: false },
          { label: 'PACKETS PER SECOND', value: p.pps, quantity: 'number', chainable: false },
          { label: 'ON-THE-WIRE RATE', value: p.wireBps, quantity: 'datarate', unit: 'mbps' },
        ];
      },
      steps: (v) => {
        const p = netPackets(n(v.channels), n(v.sr), n(v.bitdepth), n(v.packetms));
        return [
          // Byte, sample and packet counts exact (audit R2, 2026-10-23): 4 figures
          // printed 18432 B as "18430 B".
          `${fmt(n(v.packetms) * 1000)} ms packet time → ${fmtCount(p.spp)} samples per channel; audio = ${fmtCount(p.spp)} × ${fmtCount(n(v.channels))} ch × ${fmt(n(v.bitdepth) / 8)} B = ${fmtCount(p.audio)} B.`,
          `${fmtCount(p.audio)} B ÷ ~${MAX_AUDIO_PER_PACKET} B per packet → ${fmtCount(p.pkts)} packet${p.pkts === 1 ? '' : 's'} per packet time, ${fmtCount(p.pps)} packets/s.`,
          `Wire rate ≈ (${fmtCount(p.audio)} B + ${fmtCount(p.pkts)} × 78 B) × 8 ÷ ${fmt(n(v.packetms) * 1000)} ms = ${fmt(p.wireBps / 1e6)} Mbit/s.`,
        ];
      },
    },
  ],
};

const TIMECODE: Workspace = {
  id: 'timecode',
  name: 'Timecode',
  tagline: 'Frames ↔︎ time, fps & pulldown',
  section: 'digital',
  reportPrefix: 'TC',
  intro:
    'SMPTE timecode counts hours, minutes, seconds, and frames. Convert a frame count to a clock ' +
    'time and back, and see the 0.1% pulldown offset, the small speed difference between 30 fps and 29.97 ' +
    'fps workflows.',
  whyItMatters:
    'Timecode is how audio, video, and lighting stay in step. Get the frame rate or the pulldown ' +
    'wrong and a session that starts in sync drifts a frame at a time — the classic film-to-video ' +
    'audio-sync headache.',
  example:
    'At 25 fps, 9000 frames = 9000 ÷ 25 = 360 s = 00:06:00:00. Running 30 fps material at 29.97 ' +
    '(0.1% pulldown) drifts ≈ 3.6 s per hour.',
  mistakes: [
    'Mixing frame rates — the same frame number lands at a different time at 24, 25, 29.97, and 30 fps, so it means nothing without its fps.',
    'Confusing 30 fps with 29.97 — that 0.1% difference is the pulldown that makes audio drift away from the picture.',
    'Forgetting that drop-frame timecode SKIPS labels (not frames) to track real time at 29.97 — it is a counting trick, not lost media.',
  ],
  warnings:
    'Non-drop conversions: time = frames ÷ fps. Pulldown offset uses the 1000/1001 (0.1%) film↔︎video ' +
    'factor. Drop-frame timecode is explained here, but this calculator does not work out drop-frame labels.',
  glossary: ['Timecode', 'Frame Rate', 'Synchronization', 'Sample Rate'],
  fields: [
    { key: 'frames', name: 'FRAME COUNT', quantity: 'number', meaning: 'number:frames', nonNegative: true, integer: true, placeholder: '9000', help: 'Total number of frames.', warn: { test: (x) => x < 0, msg: 'Frame count cannot be negative.' } },
    { key: 'fps', name: 'FRAME RATE (fps)', quantity: 'number', nonNegative: true, placeholder: '25', help: `Frames per second: ${TC_RATE_LIST.slice(0, -1).join(', ')} or ${TC_RATE_LIST[TC_RATE_LIST.length - 1]}.`, positive: true, warn: { test: (x) => x <= 0, msg: 'Frame rate must be greater than zero.' } },
    { key: 'hours', name: 'HOURS', quantity: 'number', nonNegative: true, placeholder: '0', help: 'Hours component of the timecode.' },
    { key: 'mins', name: 'MINUTES', quantity: 'number', nonNegative: true, placeholder: '6', help: 'Minutes component of the timecode.' },
    { key: 'secs', name: 'SECONDS', quantity: 'number', nonNegative: true, placeholder: '0', help: 'Seconds component of the timecode.' },
    { key: 'dur', name: 'NOMINAL DURATION', quantity: 'time', defaultUnit: 'min', placeholder: '60', help: 'How long the program runs, used to work out the pulldown offset.', positive: true, warn: { test: (x) => x <= 0, msg: 'Duration must be greater than zero.' } },
  ],
  functions: [
    {
      key: 'fromFrames',
      name: 'Frames → timecode',
      inputs: ['frames', 'fps'],
      formula: 'time = frames ÷ fps',
      plainFormula: 'The time equals the frame count divided by the frame rate.',
      explain:
        'SMPTE timecode counts hours, minutes, seconds, and frames. This converts a frame count into a clock time and breaks it into HH:MM:SS:FF. A frame number means nothing without its frame rate, since the same number lands at a different time at 24, 25, 29.97, and 30 fps.',
      keySymbols: ['÷'],
      refuse: (v) => tcRateRefusal(n(v.fps)),
      compute: (v) => {
        const totS = n(v.frames) / tcExactRate(n(v.fps));
        return [
          { label: 'TOTAL TIME', value: totS, quantity: 'time', meaning: 'time:duration', unit: 's' },
          { label: 'WHOLE SECONDS', value: Math.floor(snapWhole(totS)), quantity: 'time', unit: 's', chainable: false },
        ];
      },
      table: (v) => {
        const fps = n(v.fps);
        const totFrames = Math.round(n(v.frames));
        const fpsInt = Math.round(fps);
        const totS = Math.floor(totFrames / fpsInt);
        const h = Math.floor(totS / 3600);
        const m = Math.floor((totS % 3600) / 60);
        const s = totS % 60;
        const f = totFrames % fpsInt;
        // fps 0 (or one that rounds to 0) makes totS Infinity and m/s/f NaN —
        // show '—' cells (same convention as fmt()) rather than raw Infinity/NaN.
        const p2 = (x: number) => (Number.isFinite(x) ? String(x).padStart(2, '0') : '—');
        return {
          title: 'TIMECODE (HH:MM:SS:FF)',
          cols: ['Hours', 'Minutes', 'Seconds', 'Frames'],
          rows: [[p2(h), p2(m), p2(s), p2(f)]],
        };
      },
      steps: (v) => {
        const rate = tcExactRate(n(v.fps));
        const totS = n(v.frames) / rate;
        return [
          `Time = ${fmtCount(n(v.frames))} frames ÷ ${tcRateText(n(v.fps))} = ${fmt(totS)} s.`,
          ...tcRoundedUp(totS),
          // Comp A audit C12 (2026-11-26): the table is the non-drop LABEL, not a
          // breakdown of the real time above — at 29.97 they differ by 3.6 s/hour.
          Number.isInteger(snapWhole(rate))
            ? `The table below shows this time as HH:MM:SS:FF.`
            : `The table below is the non-drop timecode label: it counts ${fmtCount(Math.round(rate))} frames per timecode second, so at ${fmt(rate, 6)} fps it reads behind the real time above ` +
              `(${fmtCount(Math.round(n(v.frames)))} frames = ${fmt(totS)} s real, labeled ${tcLabel(Math.round(n(v.frames)), Math.round(n(v.fps)))} non-drop).`,
        ];
      },
    },
    {
      key: 'toFrames',
      name: 'Timecode → frames',
      inputs: ['hours', 'mins', 'secs', 'fps'],
      // Non-drop TIMECODE counts whole frames per timecode second — 30 labels a
      // second at 29.97 (bug pass 2026-10-01): multiplying by 29.97 returned
      // 8991 frames for 00:05:00, which the Frames → timecode table (built on
      // the same whole-frame rate) shows as 9000. Identical for 24/25/30.
      formula: 'frames = (h·3600 + m·60 + s) · round(fps)',
      plainFormula:
        'The total frames equal the hours times 3600, plus the minutes times 60, plus the seconds, all times the whole-number frame rate.',
      explain:
        'The reverse: turns an HH:MM:SS timecode into a total frame count. It converts the timecode to seconds, then multiplies by the whole-number frame rate — non-drop 29.97 timecode still counts 30 frame labels per timecode second, so it runs slightly behind the wall clock. Use it to locate an exact frame or line up audio with a picture edit.',
      keySymbols: ['·'],
      refuse: (v) => tcRateRefusal(n(v.fps)),
      compute: (v) => {
        const totS = n(v.hours) * 3600 + n(v.mins) * 60 + n(v.secs);
        const frames = Math.round(totS * Math.round(n(v.fps)));
        return [
          { label: 'TOTAL FRAMES', value: frames, quantity: 'number', meaning: 'number:frames' },
          { label: 'REAL ELAPSED TIME', value: frames / tcExactRate(n(v.fps)), quantity: 'time', meaning: 'time:duration', unit: 's' },
        ];
      },
      steps: (v) => {
        const totS = n(v.hours) * 3600 + n(v.mins) * 60 + n(v.secs);
        const fpsInt = Math.round(n(v.fps));
        const frames = Math.round(totS * fpsInt);
        return [
          `Timecode seconds = ${fmt(n(v.hours))}·3600 + ${fmt(n(v.mins))}·60 + ${fmt(n(v.secs))} = ${fmt(totS, 9)} s.`,
          `Frames = ${fmt(totS, 9)} × ${fmt(fpsInt)} (whole frames per timecode second) = ${fmt(frames, 9)}.`,
          `At ${tcRateText(n(v.fps))} those frames take ${fmt(frames, 9)} ÷ ${fmt(tcExactRate(n(v.fps)), 6)} = ${fmt(frames / tcExactRate(n(v.fps)))} s of real time.`,
        ];
      },
    },
    {
      key: 'pulldown',
      name: '0.1% pulldown offset (30 ↔︎ 29.97)',
      inputs: ['dur'],
      formula: 'offset = duration × (1/1000)',
      plainFormula: 'The pulldown offset equals the duration times one one-thousandth.',
      explain:
        'This is the 0.1% difference between 30 fps and 29.97 fps (and between 48 kHz and 47.952 kHz), which comes from the 1000/1001 film-to-video factor. Over an hour it is about 3.6 seconds of drift — the classic reason audio is pulled up or down to stay locked to the picture.',
      keySymbols: ['×', '/'],
      note: 'The 1000/1001 factor between 30 fps and 29.97 fps (and 48 kHz ↔︎ 47.952 kHz).',
      compute: (v) => {
        const off = n(v.dur) / 1000;
        return [
          { label: 'PULLDOWN OFFSET', value: off, quantity: 'time', meaning: 'time:drift' },
          { label: 'OFFSET PER HOUR', value: 3600 / 1000, quantity: 'time', chainable: false },
        ];
      },
      steps: (v) => {
        const off = n(v.dur) / 1000;
        return [
          `0.1% of ${fmt(n(v.dur))} s = ${fmt(off)} s of drift between 30 fps and 29.97 fps material.`,
          `Over an hour that is about 3.6 s, so the audio is pulled up or down by 1000/1001 to match.`,
        ];
      },
    },
  ],
};

const FIRLEN: Workspace = {
  id: 'firlen',
  name: 'FIR Filter Length',
  tagline: 'Taps for a transition band & the latency cost',
  section: 'digital',
  reportPrefix: 'FIR',
  intro:
    'A linear-phase FIR filter’s sharpness comes from its length: the narrower the transition band ' +
    'and the deeper the stopband, the more taps it needs. A tap is one multiply step in the filter, and every tap adds latency. Enter the ' +
    'sample rate, transition width, and stopband attenuation to size it.',
  whyItMatters:
    'Linear-phase EQ, oversampling, and steep crossovers all make this trade: a sharper, ' +
    'deeper filter needs more taps, and more taps add latency. A brickwall filter that looks great can add ' +
    'milliseconds of delay you have to budget for.',
  example:
    'For a 100 Hz transition at 48 kHz with 60 dB of rejection: N ≈ (48000/100)·(60/22) ≈ 1310 ' +
    'taps, and the linear-phase latency is (N−1)/2 ≈ 655 samples ≈ 13.6 ms.',
  mistakes: [
    'Chasing a razor-sharp transition without counting the latency — linear-phase delay is half the filter length.',
    'Forgetting the taps scale with SAMPLE RATE — the same transition width in Hz needs far more taps at 96 kHz than at 48 kHz.',
    'Treating the estimate as exact — window and design method shift the real tap count; this is a sizing rule of thumb.',
  ],
  warnings:
    'fred harris’s rule of thumb (harris, Multirate Signal Processing for Communication Systems): N ≈ (fs/Δf)·(A/22), ' +
    'with Δf the transition width (Hz) and A the stopband attenuation (dB). The result is exactly what ' +
    'that rule gives; the rule itself is an ESTIMATE — an optimal (Parks–McClellan) design usually ' +
    'lands within about 10% of it; a windowed-sinc design needs more taps. Linear-phase latency = ' +
    '(N−1)/2 samples, exactly. A transition band wider than half the sample rate is refused.',
  glossary: ['FIR Filter', 'Linear Phase', 'Latency', 'Sample Rate', 'Transition Band'],
  fields: [
    { key: 'sr', name: 'SAMPLE RATE', quantity: 'samplerate', defaultUnit: 'srkhz', placeholder: '48', help: 'Processing sample rate.', positive: true, warn: { test: (x) => x <= 0, msg: 'Sample rate must be greater than zero.' } },
    { key: 'trans', name: 'TRANSITION WIDTH', quantity: 'frequency', placeholder: '100', help: 'The width in Hz between the passband edge and the stopband edge.', positive: true, warn: { test: (x) => x <= 0, msg: 'Transition width must be greater than zero.' } },
    { key: 'atten', name: 'STOPBAND ATTENUATION', quantity: 'db', nonNegative: true, placeholder: '60', help: 'How deep the stopband rejection must be, in dB.', positive: true, warn: { test: (x) => x <= 0, msg: 'Attenuation must be greater than zero.' } },
    { key: 'taps', name: 'TAP COUNT', quantity: 'number', meaning: 'number:taps', nonNegative: true, integer: true, placeholder: '1024', help: 'Filter length in taps, for “Latency from a tap count”.', positive: true, warn: { test: (x) => x <= 0, msg: 'Tap count must be greater than zero.' } },
  ],
  functions: [
    {
      key: 'sizeTaps',
      name: 'Taps & latency for a transition',
      inputs: ['sr', 'trans', 'atten'],
      formula: 'N ≈ (fs/Δf)·(A/22); latency = (N−1)/2',
      plainFormula:
        'The number of taps is about the sample rate divided by the transition width, times the stopband attenuation over 22; the latency is the number of taps minus one, divided by two.',
      explain:
        'A linear-phase FIR filter’s sharpness comes from its length: a narrower transition band and a deeper stopband both need more taps, and every tap adds latency. This sizes the tap count by fred harris’s rule of thumb, which is an estimate: a real design comes out close to it, but not exactly the same. It also gives the delay for that tap count, which is exact for a linear-phase filter.',
      keySymbols: ['≈', 'fs', '/', 'Δ', '·', '−'],
      compute: (v) => {
        const tooWide = firTransitionTooWide(n(v.sr), n(v.trans));
        if (tooWide) return [{ label: 'NO SUCH FILTER', text: tooWide, refusal: true }];
        const N = Math.ceil(snapWhole((n(v.sr) / n(v.trans)) * (n(v.atten) / 22)));
        // A filter has at least one tap (calc check A, 2026-10-03): 0 dB of
        // stopband gave N = 0 taps and a NEGATIVE latency of −0.5 samples.
        if (!(N >= 1)) throw new Error('a filter needs at least one tap');
        const latS = (N - 1) / 2;
        return [
          { label: 'FILTER TAPS (N)', value: N, quantity: 'number', meaning: 'number:taps' },
          { label: 'LATENCY', value: latS / n(v.sr), quantity: 'time', meaning: 'time:latency:processing', unit: 'ms' },
          { label: 'LATENCY IN SAMPLES', value: latS, quantity: 'samples', chainable: false },
          // A half sample is real here, not a rounding slip (beginner audit
          // 2026-11-14: "654.5 samples" puzzled a learner who thinks samples are
          // whole): an even tap count puts the filter's center between two taps.
          ...(Number.isInteger(snapWhole(latS)) ? [] : [{ label: 'WHY HALF A SAMPLE', text: 'With an even number of taps the filter’s center falls halfway between two taps, so its delay really is a whole number of samples plus one half.' }]),
        ];
      },
      steps: (v) => {
        const tooWide = firTransitionTooWide(n(v.sr), n(v.trans));
        if (tooWide) return [tooWide];
        const N = Math.ceil(snapWhole((n(v.sr) / n(v.trans)) * (n(v.atten) / 22)));
        const latS = (N - 1) / 2;
        return [
          `N ≈ (${fmt(n(v.sr))} ÷ ${fmt(n(v.trans))}) × (${fmt(n(v.atten))} ÷ 22) = ${fmtCount(N)} taps.`,
          `Linear-phase latency = (N−1)/2 = ${fmtSamples(latS)} samples = ${fmt((latS / n(v.sr)) * 1000)} ms.`,
        ];
      },
    },
    {
      key: 'latency',
      name: 'Latency from a tap count (reverse)',
      inputs: ['sr', 'taps'],
      formula: 'latency = (N − 1) / 2 samples',
      plainFormula: 'The latency equals the number of taps minus one, divided by two, in samples.',
      explain:
        'A linear-phase FIR filter delays the signal by half the filter’s length. This converts a known tap count into that fixed latency in samples and milliseconds, so you know how much delay to plan for.',
      keySymbols: ['−', '/'],
      compute: (v) => {
        // 0 taps is no filter (calc check A, 2026-10-03): it printed a NEGATIVE
        // latency (−0.5 samples, −0.0104 ms at 48 kHz).
        if (!(n(v.taps) >= 1)) throw new Error('a filter needs at least one tap');
        const latS = (n(v.taps) - 1) / 2;
        return [
          { label: 'LATENCY', value: latS / n(v.sr), quantity: 'time', meaning: 'time:latency:processing', unit: 'ms' },
          { label: 'LATENCY IN SAMPLES', value: latS, quantity: 'samples', chainable: false },
          // A half sample is real here, not a rounding slip (beginner audit
          // 2026-11-14: "654.5 samples" puzzled a learner who thinks samples are
          // whole): an even tap count puts the filter's center between two taps.
          ...(Number.isInteger(snapWhole(latS)) ? [] : [{ label: 'WHY HALF A SAMPLE', text: 'With an even number of taps the filter’s center falls halfway between two taps, so its delay really is a whole number of samples plus one half.' }]),
        ];
      },
      steps: (v) => {
        const latS = (n(v.taps) - 1) / 2;
        return [
          `Latency = (${fmtCount(n(v.taps))} − 1) ÷ 2 = ${fmtSamples(latS)} samples.`,
          `At ${fmt(n(v.sr))} Hz that is ${fmt((latS / n(v.sr)) * 1000)} ms of delay.`,
        ];
      },
    },
  ],
};

const CONVOLUTION: Workspace = {
  id: 'convolution',
  name: 'Convolution Resources',
  tagline: 'IR length → compute & memory cost',
  section: 'digital',
  reportPrefix: 'CONV',
  intro:
    'Convolution reverb multiplies your signal by every sample of an impulse response (IR). Direct-form ' +
    'convolution does every one of those multiplications in turn, which takes a huge amount of computing. This workspace shows the raw multiply-accumulate load and ' +
    'the memory an IR needs, plus the latency of a processing block.',
  whyItMatters:
    'It explains why convolution reverb is heavy and why real plug-ins use PARTITIONED FFT ' +
    'convolution instead of brute force. The numbers show how much computing work brute force takes ' +
    'and how much latency your block size adds.',
  example:
    'A 2 s IR at 48 kHz stereo: 96000 taps per channel. Direct form = 96000×48000×2 ≈ 9.2 billion ' +
    'MAC/s (multiply-accumulates per second) — a very heavy load for one reverb, which is why FFT partitioning exists. The IR itself is ' +
    '≈ 768 kB as 32-bit floats.',
  mistakes: [
    'Assuming direct-form convolution is practical — the MAC/s count shows why real plug-ins use partitioned FFT convolution for long IRs.',
    'Forgetting cost scales with BOTH IR length and sample rate — a 96 kHz project doubles the taps of the same reverb.',
    'Thinking a bigger FFT block improves quality — a bigger block is only cheaper per sample, and it adds delay; partitioning keeps the first block small.',
  ],
  warnings:
    'Direct-form teaching figures: taps = IR seconds × sample rate; MAC/s = taps × sample rate × ' +
    'channels; memory = taps × 4 bytes × channels (32-bit float). Real engines use partitioned FFT ' +
    'convolution — orders of magnitude cheaper than these direct-form numbers.',
  glossary: ['Convolution', 'Impulse Response', 'Latency', 'Sample Rate', 'FFT'],
  fields: [
    { key: 'irSec', name: 'IR LENGTH', quantity: 'time', defaultUnit: 's', placeholder: '2', help: 'Duration of the impulse response.', positive: true, warn: { test: (x) => x <= 0, msg: 'IR length must be greater than zero.' } },
    { key: 'sr', name: 'SAMPLE RATE', quantity: 'samplerate', defaultUnit: 'srkhz', placeholder: '48', help: 'Processing sample rate.', positive: true, warn: { test: (x) => x <= 0, msg: 'Sample rate must be greater than zero.' } },
    { key: 'channels', name: 'CHANNELS', quantity: 'number', nonNegative: true, integer: true, placeholder: '2', help: 'Number of channels processed.', positive: true, warn: { test: (x) => x <= 0, msg: 'Channels must be greater than zero.' } },
    { key: 'block', name: 'BLOCK SIZE', quantity: 'samples', integer: true, placeholder: '512', help: 'Processing block / FFT partition size, for the latency figure.', positive: true, warn: { test: (x) => x <= 0, msg: 'Block size must be greater than zero.' } },
  ],
  functions: [
    {
      key: 'cost',
      name: 'Direct-form compute & memory',
      primaryResultLabel: 'DIRECT-FORM LOAD (GMAC/s)',
      inputs: ['irSec', 'sr', 'channels'],
      formula: 'taps = IR·fs; MAC/s = taps·fs·ch; mem = taps·4·ch',
      plainFormula:
        'The tap count equals the impulse-response length times the sample rate; the multiply-accumulates per second equal the taps times the sample rate times the channels; and the memory equals the taps times four bytes times the channels.',
      explain:
        'Direct convolution multiplies your signal by every sample of an impulse response. This shows the raw multiply-accumulate load and the memory an IR needs — numbers so large they explain why real convolution reverbs use partitioned FFT convolution instead of brute force.',
      keySymbols: ['·', 'fs', '/'],
      // A tap count is whole, and an IR needs at least one sample (audit R2,
      // 2026-10-23): a 2 µs IR at 48 kHz printed "0.096 samples".
      refuse: (v) =>
        n(v.irSec) * n(v.sr) < 1 ? 'The IR is shorter than one sample at this rate — enter a longer IR.' : null,
      compute: (v) => {
        const taps = Math.ceil(snapWhole(n(v.irSec) * n(v.sr)));
        const macs = taps * n(v.sr) * n(v.channels);
        return [
          { label: 'IR LENGTH IN TAPS', value: taps, quantity: 'samples', chainable: false },
          { label: 'DIRECT-FORM LOAD (GMAC/s)', value: macs / 1e9, quantity: 'number', chainable: false },
          { label: 'IR MEMORY (32-bit float)', value: taps * 4 * n(v.channels), quantity: 'datasize', unit: 'mb', chainable: false },
        ];
      },
      steps: (v) => {
        const exact = n(v.irSec) * n(v.sr);
        const taps = Math.ceil(snapWhole(exact));
        const macs = taps * n(v.sr) * n(v.channels);
        return [
          Number.isInteger(snapWhole(exact))
            ? `Taps = ${fmt(n(v.irSec))} s × ${fmt(n(v.sr))} Hz = ${fmtCount(taps)} per channel.`
            : `Taps = ${fmt(n(v.irSec))} s × ${fmt(n(v.sr))} Hz = ${fmt(exact, 6)}, rounded up to ${fmtCount(taps)} whole taps per channel.`,
          `Direct MAC/s = ${fmtCount(taps)} × ${fmt(n(v.sr))} × ${fmtCount(n(v.channels))} ch = ${fmt(macs / 1e9)} GMAC/s.`,
          `Memory = ${fmtCount(taps)} × 4 B × ${fmtCount(n(v.channels))} = ${fmt((taps * 4 * n(v.channels)) / 1e6)} MB. The MAC/s load above is why real plug-ins partition with FFTs.`,
        ];
      },
    },
    {
      key: 'blockLatency',
      name: 'Processing-block latency',
      inputs: ['block', 'sr'],
      formula: 'latency = block ÷ sample rate',
      plainFormula: 'The latency equals the block size divided by the sample rate.',
      explain:
        'Block-based processing adds delay: a whole block must fill before it can be processed. This converts a processing or FFT-partition block size into that latency. Partitioned convolution keeps the first block small to cut this delay while staying efficient on the long tail.',
      keySymbols: ['÷'],
      compute: (v) => {
        return [
          { label: 'BLOCK LATENCY', value: n(v.block) / n(v.sr), quantity: 'time', meaning: 'time:latency:processing', unit: 'ms' },
          { label: 'ROUND-TRIP (2× BLOCK)', value: (n(v.block) / n(v.sr)) * 2, quantity: 'time', unit: 'ms', chainable: false },
        ];
      },
      steps: (v) => {
        return [
          `Block latency = ${fmtCount(n(v.block))} samples ÷ ${fmt(n(v.sr))} Hz = ${fmt((n(v.block) / n(v.sr)) * 1000)} ms.`,
          `Uniform-block convolution adds about one block of delay; mixed-size (non-uniform) partitioned schemes keep the FIRST block small to cut this.`,
        ];
      },
    },
  ],
};

// ---------------------------------------------------------------------------
// Bit Depth · Dynamic Range · Quantization (owner 2026-08-10)
// ---------------------------------------------------------------------------

const BITDEPTH: Workspace = {
  id: 'bitdepth',
  name: 'Bit Depth · Dynamic Range',
  tagline: 'Bits → theoretical SNR, dynamic range & quantization levels',
  section: 'digital',
  reportPrefix: 'BIT',
  intro:
    'This workspace shows what one more bit gives you. Each bit doubles the number of quantization levels and adds ' +
    'about 6 dB of theoretical dynamic range. Enter a bit depth to see its ideal signal-to-noise ' +
    'ratio, its dynamic range, and how many distinct code values it can store — or solve backward ' +
    'for the bit depth a target dynamic range needs.',
  whyItMatters:
    'It explains why 24-bit recording is standard (≈ 144 dB of theoretical range is far more than ' +
    'any room or converter can deliver, so leaving headroom costs nothing), why 16-bit is fine for a finished master ' +
    '(≈ 96 dB comfortably exceeds most playback environments), and where the "6 dB per bit" rule ' +
    'of thumb comes from.',
  example:
    '16-bit: SNR ≈ 6.02 × 16 + 1.76 ≈ 98.1 dB, from 2¹⁶ = 65,536 levels. 24-bit: 6.02 × 24 + 1.76 ' +
    '≈ 146.2 dB, from 2²⁴ = 16,777,216 levels. Each added bit is one more doubling of levels and ' +
    '≈ 6 dB more range.',
  mistakes: [
    'Quoting the SNR without the +1.76 dB — "6 dB per bit" gives the DYNAMIC RANGE (6.02·N); the full-scale-sine SNR adds ≈ 1.76 dB on top.',
    'Expecting a real converter to reach the theoretical figure — thermal noise, jitter and analog stages put practical 24-bit converters near 120 dB, not 146 dB. The formula is the CEILING.',
    'Believing more bits raise the loudest level — bit depth sets how far BELOW full scale the noise floor sits (dynamic range), not the maximum level.',
    'Forgetting that dither adds noise — 6.02·N + 1.76 dB assumes the quantization error behaves as smooth white noise. Proper (TPDF) dither guarantees that, but adds about 4.8 dB of noise, so a dithered system’s ideal SNR is about 6.02·N − 3.01 dB (93.3 dB at 16 bits). Without dither a low-level signal distorts instead.',
  ],
  warnings:
    'Theoretical ideal: SNR = 6.02·N + 1.76 dB for a full-scale sine against quantization noise of ' +
    'power q²/12, where q is one quantization step; the exact figures are 20·log₁₀2 = 6.0206 dB per bit and 10·log₁₀1.5 = 1.761 dB; dynamic range ' +
    '= 6.02·N dB; levels = 2^N. With TPDF dither the noise is 4.77 dB higher (SNR 6.02·N − 3.01 dB). ' +
    'Real converters fall short because of analog noise, jitter, and reference limits — treat it ' +
    'as the ideal limit, not a number you will measure.',
  glossary: ['Bit Depth', 'Dynamic Range', 'Quantization', 'Dither', 'Signal-to-Noise Ratio'],
  fields: [
    { key: 'bits', name: 'BIT DEPTH', quantity: 'number', meaning: 'number:bits', nonNegative: true, integer: true, positive: 'BIT DEPTH must be at least 1 bit (common values: 16, 24, 32).', placeholder: '24', help: 'Bits per sample — common PCM depths are 16, 24 and 32.', warn: { test: (x) => x <= 0 || x > 64, msg: 'Bit depth should be a positive number of bits (common values: 16, 24, 32).' } },
    { key: 'dr', name: 'TARGET DYNAMIC RANGE', quantity: 'db', nonNegative: true, placeholder: '96', help: 'The dynamic range you need, in dB. The calculator finds the bit depth for it.', positive: true, warn: { test: (x) => x <= 0, msg: 'Dynamic range must be positive.' } },
  ],
  functions: [
    {
      key: 'fromBits',
      name: 'SNR, dynamic range & levels from bit depth',
      inputs: ['bits'],
      formula: 'SNR = 6.02·N + 1.76 dB; range = 6.02·N; levels = 2^N',
      plainFormula:
        'The signal-to-noise ratio equals 6.02 times the number of bits plus 1.76 dB; the dynamic range equals 6.02 times the bits; and the number of levels equals two raised to the bits.',
      explain:
        'This shows what one more bit gives you. Each bit doubles the quantization levels and adds 6.02 dB of theoretical dynamic range; a full-scale sine’s SNR adds 1.76 dB on top. That is the undithered ideal (quantization noise only); TPDF dither adds 4.77 dB of noise, and real converters fall lower still. Bit depth sets how far below full scale the noise floor sits, not the maximum level.',
      keySymbols: ['·', 'x²'],
      // 2^N overflows past 1023 bits (audit R2, 2026-10-23): LEVELS read "—".
      refuse: (v) =>
        Number.isFinite(Math.pow(2, n(v.bits)))
          ? null
          : 'With that many bits, the number of code values is larger than any number this app can show — enter a real PCM depth: 16, 24 or 32 bits.',
      compute: (v) => {
        const N = n(v.bits);
        return [
          { label: 'THEORETICAL SNR (full-scale sine)', value: DB_PER_BIT * N + FULL_SCALE_SINE_DB, quantity: 'db' },
          { label: 'DYNAMIC RANGE', value: DB_PER_BIT * N, quantity: 'db', chainable: false },
          { label: 'SNR WITH TPDF DITHER', value: DB_PER_BIT * N + FULL_SCALE_SINE_DB - TPDF_NOISE_DB, quantity: 'db', chainable: false },
          { label: 'QUANTIZATION LEVELS 2^N', value: Math.pow(2, N), quantity: 'number', chainable: false },
          // Past 10 million the number above prints in calculator notation
          // ("1.678e7"); it is also written out (beginner audit 2026-11-14).
          ...(levelsInWords(Math.pow(2, N)) ? [{ label: 'THAT IS', text: levelsInWords(Math.pow(2, N))! }] : []),
        ];
      },
      steps: (v) => {
        const N = n(v.bits);
        return [
          `Each bit is one binary digit, so the number of distinct code values is 2^${fmtCount(N)} = ${fmtCount(Math.pow(2, N))}.`,
          `Dynamic range = 6.0206 × N = 6.0206 × ${fmtCount(N)} = ${fmt(DB_PER_BIT * N)} dB — the "≈ 6 dB per bit" rule (6.0206 = 20·log₁₀2).`,
          `Full-scale-sine SNR adds 1.761 dB: ${fmt(DB_PER_BIT * N)} + 1.761 = ${fmt(DB_PER_BIT * N + FULL_SCALE_SINE_DB)} dB — quantization noise only.`,
          `With TPDF dither the noise rises 4.77 dB: ${fmt(DB_PER_BIT * N + FULL_SCALE_SINE_DB - TPDF_NOISE_DB)} dB. Real converters land below both.`,
        ];
      },
    },
    {
      key: 'bitsFromRange',
      name: 'Bit depth for a target dynamic range (reverse)',
      inputs: ['dr'],
      formula: 'N = dynamic range / 6.02 (rounded up)',
      plainFormula: 'The number of bits equals the dynamic range divided by 6.02, rounded up to a whole number.',
      explain:
        'The reverse: the bit depth a target dynamic range needs. Since each bit adds about 6.02 dB, the calculator divides the target by 6.02 and rounds up to a whole bit — then shows the range those whole bits actually deliver. In practice you round up to the next standard depth (16, 24, 32).',
      keySymbols: ['/'],
      compute: (v) => {
        const dr = n(v.dr);
        const exact = dr / DB_PER_BIT;
        const need = Math.ceil(snapWhole(exact));
        return [
          { label: 'BITS NEEDED (rounded up)', value: need, quantity: 'number', meaning: 'number:bits' },
          { label: 'EXACT (unrounded)', value: exact, quantity: 'number', chainable: false },
          { label: 'RANGE THOSE BITS ACTUALLY GIVE', value: DB_PER_BIT * need, quantity: 'db', chainable: false },
        ];
      },
      steps: (v) => {
        const dr = n(v.dr);
        const exact = dr / DB_PER_BIT;
        const need = Math.ceil(snapWhole(exact));
        return [
          `Each bit adds 6.0206 dB (20·log₁₀2), so bits = range ÷ 6.0206 = ${fmt(dr)} ÷ 6.0206 = ${fmt(exact)}.`,
          `Bits come in whole numbers, so round UP to ${fmtCount(need)} bit${need === 1 ? '' : 's'} — which delivers 6.0206 × ${fmtCount(need)} = ${fmt(DB_PER_BIT * need)} dB of range.`,
          `(For example, a 90 dB target needs 15 bits, so in practice you would pick 16-bit, the next standard depth up.)`,
        ];
      },
    },
  ],
};

export const WORKSPACES_DIGITAL_ADV: Workspace[] = [CLOCKDRIFT, NETAUDIO, TIMECODE, FIRLEN, CONVOLUTION, BITDEPTH];
