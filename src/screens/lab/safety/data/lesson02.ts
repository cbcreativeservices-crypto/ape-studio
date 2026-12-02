/**
 * Pro Audio Safety Lab — Lesson 2, "Hearing conservation and cumulative
 * exposure" (spec §5 Lesson 2). Pure data, zero React. NO SOUND (S7).
 *
 * Simulator: the Daily Sound Exposure Planner. The learner builds a fictional
 * shift from segments (load-in, soundcheck, rehearsal, show, breaks, load-out,
 * optional time away from work), each with a declared A-weighted average level
 * and a duration. The engine (built later; it calls the app's existing
 * exposure function) uses T(L) = 8 × 2^((85 − L)/3) h and D = 100 × Σ(Ci / T(Li)),
 * float arithmetic, unrounded sum, rounded display only. The numbers in the
 * captions are the spec's verification set:
 *   85/8 h = 100%; 88/2 h = 50%; 94/30 min = 50%; together 100%; 100/15 min = 100%;
 *   94/2 h = 200%; 90/1 h ≈ 39.7% (39.685%); zero time = 0;
 *   example day 85/2 h + 91/1 h + 97/15 min = 25 + 50 + 50 = 125%;
 *   last segment at 94/15 min → 25 + 50 + 25 = 100%;
 *   alternative: last segment at 91/15 min → 25 + 50 + 12.5 = 87.5%.
 * Labeled "a recommended occupational exposure model, not a legal compliance
 * meter"; the 3 dB exchange is an approximation to equal energy. No peak or
 * impulsive certification, no microphone, no earplug-rating subtraction.
 */
import type { SafetyLessonDef } from '../labTypes';

export const SAFETY_LESSON_02: SafetyLessonDef = {
  id: 's02_hearing',
  num: 2,
  title: 'Hearing conservation and cumulative exposure',
  purpose:
    'Sound exposure is part of every audio job. Hearing damage builds up over time, often without pain, and it can be permanent, so it is planned for across the whole day.',
  points: [
    'Noise-induced hearing loss builds up. A temporary threshold shift (dull hearing after a loud day) can recover; a permanent threshold shift does not. Tinnitus (ringing or hissing) and hyperacusis (ordinary sounds feeling too loud) can come with it.',
    'Exposure depends on level and time together. Sound levels for hearing are measured A-weighted (dBA), and an equivalent continuous level (Leq) describes a changing sound as one steady level with the same energy. Very short, sharp peaks and impulses are a separate concern this planner does not model.',
    'In the model used here, every 3 dB increase halves the time it takes to reach the same daily dose. Exposure away from work, such as concerts, clubs, earbuds and power tools, adds to the same ears.',
    'A ringing ear is not a reliable dosimeter. Persistent ringing, muffled hearing or other changes deserve a hearing assessment from a qualified clinician, and a sudden loss of hearing needs urgent medical care. This lab does not test hearing.',
    'Control the sound first: lower levels, aim and place speakers, add distance and limit time (engineering and administrative controls). Then add well-fitted hearing protection as needed. The number on an earplug package is not a personal guarantee, and it is not simply subtracted from a measured dBA.',
  ],
  figure: {
    caption:
      'The Daily Sound Exposure Planner: a timeline of one fictional workday split into segments, each a bar labeled with its average level in dBA and its duration. Beside it, a dose meter shows each segment’s share and the running total against 100% of the recommended daily dose. A banner names the model and its limits.',
    key: [
      'Segment bar (activity name)',
      'Average level, dBA (fictional, declared)',
      'Duration, h / min',
      'Segment’s share of the dose, %',
      'Total dose, % of the recommended daily dose',
      '100% line (recommended daily dose reached)',
      'Quiet break (below the model’s range)',
      'Unmeasured interval (total marked PARTIAL)',
      'Model banner: recommended occupational exposure model, not a legal compliance meter',
    ],
  },
  interaction: {
    kind: 'simulator',
    unit: 's02_task',
    intro:
      'Build a fictional shift from segments. Each segment has a declared average level in dBA and a duration. The planner shows each segment’s share of a recommended daily dose and the total. It is a recommended occupational exposure model, not a legal compliance meter, and it plays no sound. Below 100% never means harmless.',
    controls: [
      {
        id: 'segments',
        label: 'SEGMENTS',
        note: 'Add or remove: load-in, soundcheck, rehearsal, show, break, load-out, time away from work. Order does not change the total.',
      },
      { id: 'level', label: 'LEVEL', range: '80–110 dBA', note: 'The selected segment’s declared A-weighted average level (fictional).' },
      { id: 'duration', label: 'DURATION', range: '0 min – 12 h', note: 'Hours and minutes. Zero time adds nothing; negative or blank values are refused.' },
      {
        id: 'distance',
        label: 'DISTANCE',
        note: 'Tap key: NEAR / MID / FAR from the source. An illustrative scenario choice that sets a lower or higher example level, not a prediction for a real room.',
      },
      {
        id: 'break',
        label: 'QUIET BREAK',
        note: 'Adds a quiet break. It lowers future exposure only; it never erases dose already taken.',
      },
      {
        id: 'measured',
        label: 'MEASURED',
        note: 'Tap key: KNOWN or UNMEASURED for the selected segment. Any unmeasured time marks the total PARTIAL.',
      },
    ],
    states: [
      {
        id: 'ref_85_8h',
        label: '85 dBA for 8 hours',
        caption: 'One segment, 85 dBA for 8 h: 100% of the recommended daily dose. This is the reference point of the model.',
        alert: 'Recommended daily dose reached. Further exposure today adds to it.',
      },
      {
        id: 'seg_88_2h',
        label: '88 dBA for 2 hours',
        caption: 'At 88 dBA the model allows 4 h, so 2 h is 50%. Three decibels more, half the time.',
      },
      {
        id: 'seg_94_30m',
        label: '94 dBA for 30 minutes',
        caption: 'At 94 dBA the model allows 1 h, so 30 min is 50%. Six decibels above 88, a quarter of the time.',
      },
      {
        id: 'pair_100',
        label: '88 dBA for 2 h, then 94 dBA for 30 min',
        caption: 'The two segments add: 50% + 50% = 100%. Shares are added; levels are never averaged.',
        alert: 'Recommended daily dose reached. Reduce any further exposure today.',
      },
      {
        id: 'seg_100_15m',
        label: '100 dBA for 15 minutes',
        caption: 'At 100 dBA the model allows only 15 min. One loud quarter hour is a full day’s recommended dose.',
        alert: 'Recommended daily dose reached in 15 minutes.',
      },
      {
        id: 'seg_94_2h',
        label: '94 dBA for 2 hours',
        caption: 'Twice the 1 h the model allows at 94 dBA: 200%.',
        alert: 'Recommended daily dose exceeded (200%). Lower the level, shorten the time, or both.',
      },
      {
        id: 'seg_90_1h',
        label: '90 dBA for 1 hour',
        caption: 'At 90 dBA the model allows about 2 h 31 min, so 1 h is about 39.7%. Values between table rows follow the same curve.',
      },
      {
        id: 'zero_time',
        label: 'A segment with zero time',
        caption: 'A segment with a level but zero duration adds 0%. That is different from an unmeasured segment, which is unknown.',
      },
      {
        id: 'example_day',
        label: 'Example day',
        caption: 'Load-in 85 dBA for 2 h (25%) + soundcheck 91 dBA for 1 h (50%) + show peak section 97 dBA for 15 min (50%) = 125%.',
        alert: 'Recommended daily dose exceeded (125%). A single loud stretch used half the day’s budget.',
      },
      {
        id: 'example_reduced',
        label: 'Example day, last segment at 94 dBA',
        caption: 'The same day with the last 15 min at 94 dBA: 25% + 50% + 25% = 100%. Still at the recommended daily dose, not under it.',
        alert: 'Recommended daily dose reached. Look for a further reduction.',
      },
      {
        id: 'example_lower',
        label: 'Example day, last segment at 91 dBA',
        caption: 'Bringing the last 15 min down to 91 dBA: 25% + 50% + 12.5% = 87.5%. Lower, though below 100% never means harmless.',
      },
      {
        id: 'quiet_break',
        label: 'A quiet break added',
        caption: 'The break sits outside the model’s range and adds no modeled dose. The dose already taken stays; breaks lower what comes next, never what came before.',
      },
      {
        id: 'partial',
        label: 'An unmeasured segment',
        caption: 'One segment has no known level. The total is marked PARTIAL: it shows only the known segments, and the real dose is higher by an unknown amount.',
        alert: 'Total is PARTIAL. Unknown exposure cannot be counted as zero.',
      },
    ],
  },
  checks: [
    {
      id: 's02_q1',
      prompt: 'In this model, 88 dBA is allowed 4 hours. How long is allowed at 91 dBA for the same dose?',
      choices: [
        {
          id: 'a_2h',
          text: '2 hours: each 3 dB increase halves the time.',
          why: 'Right. 3 dB more is roughly twice the sound energy, so the model allows half the time.',
        },
        {
          id: 'b_3h',
          text: '3 hours 15 minutes: a small change in level makes a small change in time.',
          why: 'Decibels are logarithmic. Three more decibels halves the time in this model.',
        },
        {
          id: 'c_4h',
          text: 'Still 4 hours: 3 dB is too small to matter.',
          why: '3 dB is about double the sound energy. It halves the allowed time.',
        },
      ],
      correctId: 'a_2h',
    },
    {
      id: 's02_q2',
      prompt: 'A day has 2 h at 88 dBA (50%) and 30 min at 94 dBA (50%). What is the day’s total in this model?',
      choices: [
        {
          id: 'a_91',
          text: 'Average the levels: about 91 dBA, which is under 100%.',
          why: 'Levels are never averaged like ordinary numbers. Each segment’s share of the dose is added.',
        },
        {
          id: 'b_100',
          text: '100%: the shares add up to the full recommended daily dose.',
          why: 'Right. 50% + 50% = 100%. The recommended daily dose is reached, so further exposure is reduced.',
        },
        {
          id: 'c_50',
          text: '50%: only the louder segment counts.',
          why: 'Every segment counts. Doses add across the whole day.',
        },
      ],
      correctId: 'b_100',
    },
    {
      id: 's02_q3',
      prompt: 'A phone sound meter app reads 82 dBA during a show. What does that tell you?',
      choices: [
        {
          id: 'a_proves',
          text: 'Exposure is below 85 dBA, so the crew needs no hearing plan.',
          why: 'A phone microphone is not a calibrated instrument, and one reading is not a day’s exposure.',
        },
        {
          id: 'b_estimate',
          text: 'Only a rough estimate. It cannot establish actual exposure; use appropriate measurement.',
          why: 'Right. Phone readings vary with the microphone, the case and placement. Decisions rely on suitable measurement and a plan.',
        },
        {
          id: 'c_add_rating',
          text: 'Subtract the earplugs’ package rating to find the exposure at the ear.',
          why: 'Package ratings are not personal guarantees and are not simply subtracted from a dBA reading.',
        },
      ],
      correctId: 'b_estimate',
    },
    {
      id: 's02_q4',
      prompt: 'When should hearing be protected?',
      choices: [
        {
          id: 'a_when_ringing',
          text: 'When your ears start ringing.',
          why: 'Ringing can appear after damage is already done, or not appear at all. It is not a dosimeter.',
        },
        {
          id: 'b_when_painful',
          text: 'When the sound becomes painful.',
          why: 'Damage happens well below the level of pain.',
        },
        {
          id: 'c_before',
          text: 'Before exposure, planned across the whole day, without waiting for symptoms.',
          why: 'Right. Plan the day, control the sound first, and add hearing protection as needed before symptoms appear.',
        },
      ],
      correctId: 'c_before',
    },
  ],
  checkUnit: 's02_check',
  takeaway:
    'Plan hearing conservation across the entire day; a single soundcheck can consume substantial exposure budget.',
  // Exact live glossary names only (Comp A check 2026-11-29 + cable lab list 2026-08-15); unverified names dropped.
  glossary: [],
  details: [
    {
      title: 'About this model',
      body: [
        'The planner uses a recommended occupational exposure model, not a legal compliance meter: 85 dBA for 8 hours is 100% of the recommended daily dose, and each 3 dB increase halves the time. The 3 dB step is an approximation to equal sound energy.',
        'Allowed time T at level L, in hours: T = 8 × 2^((85 − L) / 3). Dose D = 100 × the sum, over every segment, of (hours at that level ÷ T). Shares are added unrounded; only the display is rounded.',
        'Reference times: 85 dBA 8 h; 88 dBA 4 h; 91 dBA 2 h; 94 dBA 1 h; 97 dBA 30 min; 100 dBA 15 min; 103 dBA 7.5 min; 106 dBA 3.75 min.',
        'The planner models declared, steady or equivalent A-weighted levels from 80 to 110 dBA. It does not certify peak or impulsive sound and does not extend to extreme levels. Instruments and compliance procedures use their own thresholds.',
      ],
    },
    {
      title: 'Legal rules are different',
      body: [
        'Workplace law is not the same as this recommended model. One US general-industry rule, for example, sets a legal limit of 90 dBA over 8 hours with a 5 dB exchange and requires a hearing conservation program from an 85 dBA 8-hour average. Other sectors and countries have their own rules.',
        'This planner is a learning tool. It never decides whether a workplace meets the law.',
      ],
    },
    {
      title: 'Never average decibels like ordinary numbers',
      body: [
        'Two segments at 80 and 100 dBA do not average to 90 dBA. Decibels are logarithmic, so the louder segment dominates.',
        'An energy average over time uses 10 × log10(Σ(ti × 10^(Li/10)) ÷ Σti). That is a different calculation from the dose formula above and is not used to score this lesson.',
      ],
    },
  ],
  tour: [
    {
      id: 't_timeline',
      anchor: 'sa.02.timeline',
      says: 'The timeline is one fictional workday. Each bar is a segment with its level in dBA and its duration.',
    },
    {
      id: 't_key',
      anchor: 'sa.02.key',
      says: 'The key names the bars, levels, durations, each share, the total, the 100% line, breaks and unmeasured time.',
    },
    {
      id: 't_controls',
      anchor: ['sa.02.segments', 'sa.02.level', 'sa.02.duration'],
      says: 'SEGMENTS adds or removes parts of the day. LEVEL and DURATION set the selected segment.',
    },
    {
      id: 't_meter',
      anchor: ['sa.02.meter', 'sa.02.banner'],
      says: 'The dose meter adds every share. The banner says it is a recommended model, not a legal compliance meter.',
    },
    {
      id: 't_options',
      anchor: ['sa.02.distance', 'sa.02.break', 'sa.02.measured'],
      says: 'DISTANCE picks an example scenario, QUIET BREAK adds rest, and MEASURED flags time whose level is unknown.',
    },
    {
      id: 't_checks',
      anchor: 'sa.02.checks',
      says: 'The quick checks come at the end of the page. Answer each one to finish the lesson.',
    },
  ],
  introduces: ['timeline', 'key', 'segments', 'level', 'duration', 'meter', 'banner', 'distance', 'break', 'measured'],
  walkthrough: [
    {
      id: 'set_85_8h',
      anchor: ['sa.02.level', 'sa.02.duration', 'sa.02.meter'],
      do: 'Set one segment to 85 dBA for 8 hours.',
      notice: 'The meter reads 100% of the recommended daily dose.',
      why: '85 dBA for 8 hours is the reference point of this model.',
      target: { control: 'state', value: 'ref_85_8h' },
    },
    {
      id: 'raise_to_88',
      anchor: ['sa.02.level', 'sa.02.meter'],
      do: 'Change it to 88 dBA for 2 hours.',
      notice: 'The meter reads 50%: at 88 dBA the model allows 4 hours.',
      why: 'Each 3 dB increase halves the allowed time.',
      target: { control: 'state', value: 'seg_88_2h' },
    },
    {
      id: 'build_example_day',
      anchor: ['sa.02.segments', 'sa.02.meter'],
      do: 'Build the example day: 85 dBA for 2 h, 91 dBA for 1 h, 97 dBA for 15 min.',
      notice: 'The shares are 25%, 50% and 50%, for a total of 125%.',
      why: 'Fifteen loud minutes used as much of the budget as a whole hour of soundcheck.',
      target: { control: 'state', value: 'example_day' },
    },
    {
      id: 'reduce_last',
      anchor: ['sa.02.level', 'sa.02.meter'],
      do: 'Lower the last segment to 94 dBA, then to 91 dBA.',
      notice: 'The total drops to 100%, then to 87.5%.',
      why: 'Reaching 100% is still at the recommended dose; a further reduction lowers it.',
      target: { control: 'state', value: 'example_lower' },
    },
    {
      id: 'add_break',
      anchor: ['sa.02.break', 'sa.02.meter'],
      do: 'Add a quiet break after the soundcheck.',
      notice: 'The total does not go down. The break adds no new dose but erases none.',
      why: 'Rest protects what comes next; it never undoes exposure already taken.',
      target: { control: 'state', value: 'quiet_break' },
    },
    {
      id: 'mark_unmeasured',
      anchor: ['sa.02.measured', 'sa.02.meter'],
      do: 'Mark one segment UNMEASURED.',
      notice: 'The total is marked PARTIAL.',
      why: 'Unknown exposure is never counted as zero.',
      target: { control: 'measured', value: 'unmeasured' },
    },
  ],
};
