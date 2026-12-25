/**
 * Grounding & Electrical Fundamentals Lab — Lesson 6, "Balanced and
 * unbalanced connections" (owner spec §9; plan §4 row 6). Pure data, zero
 * React.
 *
 * Simulator: differential subtraction (V+ = 0.5s + n, V− = −0.5s + n,
 * output = s), a small-mismatch state showing a residual, an impedance-
 * balanced source (signal on one leg, matched impedances — still balanced),
 * an unbalanced comparison, and the five-job cable picker as extra states
 * (one Interaction, kind 'simulator'; units.ts carries l06_sim only).
 * Balanced = matched impedances to the reference; connector shape never
 * establishes level, balance, protocol or power rating; speaker negative is
 * never tied to chassis or common unless the maker explicitly allows it.
 * Consistent with src/screens/lab/cable/data/lesson05.ts (signal vs speaker
 * power; instrument vs speaker cable).
 */
import type { LessonDef } from '../labTypes';

export const LESSON_06: LessonDef = {
  id: 'l06_balanced',
  num: 6,
  title: 'Balanced and unbalanced connections',
  purpose:
    'Choosing the right cable and connection is the first defense against hum and noise. This lesson shows what “balanced” really means, and why a connector’s shape cannot tell you whether a line is balanced.',
  points: [
    'A balanced line has two signal conductors whose impedances to the reference (the shared 0 V point) are matched. Impedance is opposition to alternating current, in ohms. Equal and opposite voltages are not what makes a line balanced. A differential receiver (a differential input) listens to the difference between the two conductors and rejects whatever they share.',
    'That rejection, called common-mode rejection, has a limit. It depends on frequency, and on how closely the impedances of the two conductors match at the source, along the cable and at the receiver.',
    'Conventional 3-pin analog XLR: pin 1 shield, pin 2 positive (non-inverting), pin 3 negative (inverting). Here + and − are audio polarity, not power terminals or DC positive and negative.',
    'The same TRS plug can be balanced mono (tip +, ring −, sleeve shield) or stereo (tip left, ring right, sleeve common). TS (tip-sleeve) and RCA are usually unbalanced, and their shield carries the signal return. A connector’s shape never tells you the level, the protocol or the power rating, or whether the line is balanced.',
    'Mic, instrument, line and speaker levels are for different jobs. Speaker cable carries amplifier power, not a line signal. On some amplifiers neither speaker terminal is connected to the chassis (a floating output), or two channels are joined so both terminals carry signal (a bridged output). Never connect a speaker negative to the chassis or to a shared ground unless the maker’s manual explicitly allows it.',
  ],
  figure: {
    caption:
      'Two traces enter a differential receiver. V+ carries half the signal plus noise picked up along the cable; V− carries minus half the signal plus the same noise. The receiver subtracts them and outputs the signal alone. Connectors are drawn as their mating faces: XLR pins 1, 2 and 3, and TRS tip, ring and sleeve.',
    key: [
      's — wanted signal',
      'n — noise picked up along the cable',
      'V+ (XLR pin 2 / TRS tip)',
      'V− (XLR pin 3 / TRS ring)',
      'Shield (XLR pin 1 / TRS sleeve)',
      'Differential receiver: V+ minus V−',
      'Output',
      'Twisted pair',
      'XLR mating face (pins 1, 2, 3)',
      'TRS plug: tip, ring, sleeve',
    ],
  },
  interaction: {
    kind: 'simulator',
    unit: 'l06_sim',
    intro:
      'Two input traces feed a differential receiver. Add noise, add a small mismatch, and switch the source type to see what the receiver rejects. Then open the cable picker for five real jobs. Mute before plugging or unplugging cables in real life, and keep signal cables and speaker power apart: they do different jobs.',
    controls: [
      {
        id: 'noise',
        label: 'NOISE',
        range: '0–100 %',
        note: 'How much interference the cable picks up, the same on both conductors.',
      },
      {
        id: 'mismatch',
        label: 'MISMATCH',
        range: '0–10 %',
        note: 'How much more noise one leg (one of the two signal conductors) picks up than the other. 0 % is the ideal case.',
      },
      {
        id: 'source',
        label: 'SOURCE',
        note: 'Tap to choose DIFFERENTIAL, IMPEDANCE-BALANCED or UNBALANCED.',
      },
      {
        id: 'job',
        label: 'CABLE PICKER',
        note: 'Five jobs. Pick the cable for each; the answer and the reason appear after you choose.',
      },
    ],
    states: [
      {
        id: 'ideal',
        label: 'Ideal cancellation',
        caption:
          'V+ = 0.5s + n and V− = −0.5s + n. The receiver outputs V+ − V− = s. The noise, identical on both conductors, cancels completely.',
      },
      {
        id: 'mismatch',
        label: 'Small mismatch',
        caption:
          'With a mismatch, V+ picks up a little more noise than V−, and that extra part does not cancel. Example: at MISMATCH 5 %, V+ = 0.5s + 1.05n and V− = −0.5s + n, so the output is s + 0.05n. RESIDUAL shows the share of the noise that is left.',
      },
      {
        id: 'imp_balanced',
        label: 'Impedance-balanced source',
        caption:
          'All the signal is on one leg: V+ = s + n, V− = n. The other leg carries no signal but has a matched impedance to the reference, so with MISMATCH at 0 % noise arrives equally on both legs and the output is s alone. Above 0 %, V+ picks up a little more noise, and RESIDUAL shows the share that is left. This is a balanced line, not an unbalanced one.',
      },
      {
        id: 'unbalanced',
        label: 'Unbalanced line',
        caption:
          'One signal conductor inside a shield that carries the return. Noise picked up along the way has no matching partner to cancel against, so in this model all of it reaches the input.',
      },
      {
        id: 'job_condenser',
        label: 'Job 1: condenser mic to mixer',
        caption:
          'A balanced XLR mic cable. It carries the mic signal on pins 2 and 3, and phantom power: DC power the mixer sends up the cable to run a condenser mic.',
      },
      {
        id: 'job_guitar',
        label: 'Job 2: passive guitar to a mixer mic input',
        caption:
          'An instrument cable from the guitar to a DI (direct injection) box, also called a direct box, then a balanced XLR from the DI to the mic input. The DI gives the passive guitar (one with no battery-powered electronics) the high input impedance it needs, so the guitar’s high frequencies are not dulled, and it turns the long run into a balanced line.',
      },
      {
        id: 'job_monitors',
        label: 'Job 3: interface with balanced TRS outputs to powered monitors',
        caption:
          'Balanced TRS line cables: tip +, ring −, sleeve shield. Where both ends have XLR connectors, a balanced XLR cable does the same job. Powered monitors take a line signal; their amplifiers are inside.',
      },
      {
        id: 'job_passive',
        label: 'Job 4: amplifier to passive speaker',
        caption:
          'Speaker cable rated for the amplifier’s current and the run length, never shielded instrument or mic cable. This connection carries amplifier power, so mute or switch off before plugging or unplugging cables.',
      },
      {
        id: 'job_headphone',
        label: 'Job 5: headphones to a headphone output',
        caption:
          'A stereo TRS headphone output: tip left, ring right, sleeve common. It is the same plug shape as balanced TRS, doing a different job.',
      },
    ],
  },
  checks: [
    {
      id: 'l06_q1',
      prompt: 'A cable has 1/4-inch TRS plugs on both ends. What does that tell you?',
      choices: [
        {
          id: 'a_balanced',
          text: 'It is a balanced mono line',
          why: 'It might be, but the same TRS plug is also used for stereo. The shape alone cannot say which.',
        },
        {
          id: 'b_stereo',
          text: 'It is a stereo headphone cable',
          why: 'It might be, but the same TRS plug is also used for balanced mono. The shape alone cannot say which.',
        },
        {
          id: 'c_either',
          text: 'It could be balanced mono or stereo',
          why: 'Right. The same plug is wired both ways, so its shape cannot tell you which. To know which, look at the equipment and at how the cable is used.',
        },
        {
          id: 'd_line',
          text: 'It carries line level, not mic level',
          why: 'The shape never tells you the level either. TRS plugs carry balanced line signals, insert send-and-return signals and headphone signals.',
        },
      ],
      correctId: 'c_either',
    },
    {
      id: 'l06_q2',
      prompt: 'On an unbalanced instrument cable, what does the shield do?',
      choices: [
        {
          id: 'a_noise_only',
          text: 'It only blocks noise, so it can be disconnected at one end without losing the signal',
          why: 'On an unbalanced line the shield is also the return conductor. Disconnecting it breaks the signal path.',
        },
        {
          id: 'b_return',
          text: 'It shields the signal and carries its return, so it stays connected at both ends',
          why: 'Right. An unbalanced line needs its shield for the return path.',
        },
        {
          id: 'c_protective',
          text: 'It is the protective earth for the amplifier, so it is there for safety only',
          why: 'A cable shield is never a protective earth. PE is part of the power connection.',
        },
      ],
      correctId: 'b_return',
    },
    {
      id: 'l06_q3',
      prompt:
        'Two balanced lines run past the same lighting dimmer, a strong source of electrical noise. One has closely matched impedances on its two legs; the other has a mismatch. Which rejects more of the noise?',
      choices: [
        {
          id: 'a_matched',
          text: 'The one with matched impedances',
          why: 'Right. Rejection depends on impedance balance: the better the match, the more equal the noise on both legs, and the more cancels.',
        },
        {
          id: 'b_same',
          text: 'Both reject it equally; any balanced connection cancels noise perfectly',
          why: 'Rejection has a limit and depends on impedance balance and frequency. A mismatch leaves a residual.',
        },
        {
          id: 'c_mismatched',
          text: 'The mismatched one, because its two legs carry opposite voltages',
          why: 'Balance is about matched impedances, not about the voltages on the legs.',
        },
      ],
      correctId: 'a_matched',
    },
  ],
  checkUnit: 'l06_check',
  takeaway:
    'Balance comes from matched impedances, not from the plug. Choose each cable for its job and for the gear at both ends, and keep signal and speaker power apart.',
  // Exact live glossary names only (Comp A check 2026-11-29 + cable lab list 2026-08-15).
  glossary: ['Balanced Connection', 'Unbalanced Connection', 'Common-mode rejection', 'XLR Connector', 'TRS Connector (Tip-Ring-Sleeve)', 'Direct box', 'Speaker cable', 'Impedance'],
  details: [
    {
      title: 'Why “balanced” is about impedance',
      body: [
        'Noise couples into each conductor in proportion to its impedance to the reference. When those impedances match, both conductors pick up the same noise and the subtraction removes it, whether the source drives both legs with opposite signals or drives only one.',
        'When the impedances do not match, part of the noise differs between the legs, and that part survives the subtraction.',
      ],
    },
    {
      title: 'Twisted pairs',
      body: [
        'Twisting the two signal conductors keeps them close together and swaps their positions along the run, so both pick up nearly the same interference. That makes the receiver’s subtraction more effective.',
      ],
    },
    {
      title: 'Floating and bridged amplifier outputs',
      body: [
        'On some amplifiers neither speaker terminal is connected to the chassis: the output floats, or two channels are bridged so both terminals carry signal.',
        'Tying a speaker negative to chassis, ground or another channel’s negative can damage the amplifier. Never do it unless the maker’s manual explicitly allows it.',
      ],
    },
    {
      title: 'Adapters do not balance anything',
      body: [
        'An XLR-to-TS adapter changes the plug, not the circuit. Joining a balanced output to an unbalanced input may work, lose level or misbehave, depending on the gear; the manuals say which.',
        'A DI box does the conversion properly from an unbalanced output to a balanced input. From a balanced output to an unbalanced input, a converter built for that job (often a transformer) does it. For more connector practice, see the Cable & Connector Fundamentals and Audio Connectors & Cable Selection labs.',
      ],
    },
  ],
  tour: [
    {
      id: 't_traces',
      anchor: 'ge.06.traces',
      says: 'Two input traces, V+ and V−, show the voltage on the two signal conductors. Both feed the differential receiver.',
    },
    {
      id: 't_output',
      anchor: 'ge.06.output',
      says: 'The receiver subtracts V− from V+. The output trace shows what is left: this is what would be heard.',
    },
    {
      id: 't_key',
      anchor: 'ge.06.key',
      says: 'The key names the signal, the noise, each conductor with its XLR pin and its TRS (tip, ring, sleeve) part, the receiver and the twisted pair.',
    },
    {
      id: 't_controls',
      anchor: ['ge.06.noise', 'ge.06.mismatch', 'ge.06.source'],
      says: 'NOISE adds the same interference to both conductors. MISMATCH makes one conductor pick up more of it than the other. SOURCE changes how the source drives the line.',
    },
    {
      id: 't_picker',
      anchor: ['ge.06.job', 'ge.06.answer'],
      says: 'The CABLE PICKER has five real jobs. Pick a cable for each one. The answer and the reason appear after you choose.',
    },
    {
      id: 't_checks',
      anchor: 'ge.06.checks',
      says: 'The quick checks come at the end of the page. Answer each one to finish the lesson.',
    },
  ],
  introduces: ['traces', 'output', 'key', 'noise', 'mismatch', 'source', 'job', 'answer'],
  walkthrough: [
    {
      id: 'noise_100',
      anchor: ['ge.06.noise', 'ge.06.traces', 'ge.06.output'],
      do: 'Tap NOISE, then drag the slider up to 100 %.',
      notice: 'Both input traces fill with the same noise, but the output trace stays clean: none of that noise would be heard.',
      why: 'The receiver subtracts V− from V+. The noise is the same on both conductors, so it cancels.',
      target: { control: 'noise', value: '100' },
    },
    {
      id: 'mismatch_5',
      anchor: ['ge.06.mismatch', 'ge.06.output'],
      do: 'Tap MISMATCH, then drag the slider to 5 %.',
      notice: 'RESIDUAL now reads 5 %: a small part of the noise is left in the output, and a little of it would be heard.',
      why: 'With a mismatch, one conductor picks up more noise than the other. The extra part does not cancel.',
      target: { control: 'mismatch', value: '5' },
    },
    {
      id: 'source_impedance_balanced',
      anchor: ['ge.06.source', 'ge.06.traces', 'ge.06.output'],
      do: 'Drag the MISMATCH slider back to 0 %. Then tap SOURCE and pick IMPEDANCE-BALANCED.',
      notice: 'All the signal is now on V+, and V− carries only noise. The output trace is still clean: the noise still cancels.',
      why: 'A line is balanced when its two conductors have matched impedances: the same opposition to current on each. They do not need to carry opposite voltages.',
      target: { control: 'source', value: 'impedance_balanced' },
    },
    {
      id: 'pick_guitar_cable',
      anchor: ['ge.06.job', 'ge.06.answer'],
      do: 'Tap CABLE PICKER, pick JOB 2, the passive guitar, and pick its cable.',
      notice: 'In the answer, the signal goes from the guitar through an instrument cable to a DI (direct injection) box, then through a balanced XLR cable to the mixer.',
      why: 'The DI box gives the guitar the high input impedance it needs, so its high frequencies are not dulled, and it turns the long cable run into a balanced line.',
      target: { control: 'job', value: 'job_guitar' },
      showMe: false,
    },
  ],
};
