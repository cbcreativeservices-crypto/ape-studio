/**
 * Grounding & Electrical Fundamentals Lab — Lesson 3, "Loads and power
 * distribution" (owner spec §6; plan §4 row 3). Pure data, zero React.
 *
 * Simulator: a virtual US 120 V example with two verified branch circuits.
 * Circuit A: 15 A breaker, 15 A cord and strip, a KNOWN existing 2 A load.
 * Circuit B: 20 A breaker and 20 A distribution, with a 15 A strip option
 * (the strip then limits the path). Equipment cards (fictional): mixer 1.2 A,
 * stage box 0.5 A, speakers 3.5 A each, sub 6 A, lighting 4 A. Totals: all
 * six 18.7 A; first four 8.7 A; first five 14.7 A. Unknown upstream loads →
 * "NOT VERIFIED". Verdict words are "within the stated ratings" / "exceeds",
 * never "safe" and never green. The continuous-load case (10 A continuous ×
 * 1.25 + 3 A = 15.5 A fails a 15 A example) is a teaching case in a Detail,
 * with the exceptions / local-rules caveat (owner decision D8) — never a
 * global 80% cutoff. No panel opening, no breaker upsizing.
 */
import type { LessonDef } from '../labTypes';

export const LESSON_03: LessonDef = {
  id: 'l03_distribution',
  num: 3,
  title: 'Loads and power distribution',
  purpose:
    'Sound and lighting gear share a limited amount of current. A power plan starts from real ratings and verified circuits, never from how many sockets are free.',
  points: [
    'A socket is not a circuit. Several outlets, even in different rooms, can share one breaker, and every load on that circuit counts, including ones you did not plug in.',
    'Plan from the input current on each nameplate, in amps. An amplifier’s audio output watts are not its AC power draw, and peak speaker watts never equal AC input current.',
    'For AC equipment, volts × amps (rms) gives volt-amperes (VA), and real watts = VA × power factor. So amps = watts ÷ volts holds only when the power factor is 1 or the assumption is stated. Prefer the maker’s current figure and its start-up information.',
    'The weakest rating in the path sets the limit: the circuit, a power strip, an extension cord or a connector. A 15 A strip on a 20 A circuit is still a 15 A path.',
    'Cords and reels have limits too: long runs lose voltage, and a coiled reel under heavy load can overheat, so follow the maker’s rating. Power strips are never daisy-chained, and distribution is never improvised.',
  ],
  figure: {
    caption:
      'A conceptual drawing (not a wiring guide) of two verified 120 V branch circuits; 230 V systems follow the same idea. Each runs from its breaker through a rated cord and strip to equipment cards showing nameplate current. A meter beside each circuit compares its total with the weakest rating in its path.',
    key: [
      'Breaker (circuit rating, A)',
      'Circuit A / Circuit B',
      'Rated cord (A)',
      'Power strip / rack distribution (A)',
      'Equipment card (nameplate input current, A)',
      'Existing load (already on the circuit)',
      'Weakest rating in the path',
      'Total current (A)',
      'NOT VERIFIED — unknown loads on the circuit',
    ],
  },
  interaction: {
    kind: 'simulator',
    unit: 'l03_sim',
    intro:
      'A fictional US 120 V venue. The venue’s power lead has verified two branch circuits and listed every rating in each path. Circuit A already carries a known 2 A load. Place the equipment cards and watch each total against its weakest rating. The verdict reads “within the stated ratings” or “exceeds”: a comparison of numbers, never a safety certificate.',
    controls: [
      {
        id: 'cards',
        label: 'EQUIPMENT',
        note: 'Six fictional cards: mixer 1.2 A, stage box 0.5 A, two speakers 3.5 A each, subwoofer 6 A, lighting 4 A. Tap a card, then a circuit.',
      },
      { id: 'circuit', label: 'CIRCUIT', note: 'Tap key: A or B, where the next card goes.' },
      {
        id: 'strip_b',
        label: 'B STRIP',
        note: 'Tap key: 20 A DISTRIBUTION or 15 A STRIP on Circuit B.',
      },
      {
        id: 'upstream',
        label: 'UPSTREAM',
        note: 'Tap key: VERIFIED or UNKNOWN, whether every other load on the circuit is known.',
      },
    ],
    states: [
      {
        id: 'all_on_a',
        label: 'All six cards on Circuit A',
        caption:
          'Mixer 1.2 + stage box 0.5 + speakers 3.5 + 3.5 + sub 6 + lighting 4 = 18.7 A. That alone exceeds the 15 A rating, and the known 2 A load brings Circuit A to 20.7 A.',
        alert:
          'Exceeds the stated rating. Do not power this combination. Move loads only onto capacity the venue has verified.',
      },
      {
        id: 'first_four',
        label: 'Mixer, stage box and two speakers',
        caption:
          '8.7 A of equipment plus the known 2 A load = 10.7 A on Circuit A: within the stated 15 A rating.',
      },
      {
        id: 'first_five',
        label: 'Add the subwoofer',
        caption:
          'The equipment now totals 14.7 A, which looks as if it fits under 15 A. With the known 2 A load, Circuit A carries 16.7 A and exceeds its rating. Existing loads always count.',
        alert: 'Exceeds the stated rating. The equipment alone is not the whole load on a circuit.',
      },
      {
        id: 'split',
        label: 'Sub and lighting on Circuit B',
        caption:
          'Circuit A: 8.7 A + 2 A = 10.7 A of 15 A. Circuit B: sub 6 A + lighting 4 A = 10 A of 20 A. Both are within the stated ratings, because B is a separate circuit the venue verified.',
      },
      {
        id: 'strip_limit',
        label: 'Circuit B through a 15 A strip',
        caption:
          'Circuit B’s breaker is 20 A, but this strip is rated 15 A, so the path is a 15 A path. The 10 A on it is within the stated ratings; moving both speakers here too (17 A) would exceed the strip even though it is under the breaker.',
      },
      {
        id: 'adjacent',
        label: 'The outlet next door',
        caption:
          'A second outlet on the same wall is not proof of a second circuit. Unless the venue verifies it, it may share Circuit A’s breaker, and moving a load there changes nothing.',
      },
      {
        id: 'not_verified',
        label: 'Upstream loads unknown',
        caption:
          'No one has confirmed what else is on this circuit. The meter shows NOT VERIFIED instead of a total, because a total without every load would be a guess.',
        alert:
          'Stop and ask the venue’s power lead which circuit this is and what else it feeds. Never open a panel or change a breaker to find out.',
      },
    ],
  },
  checks: [
    {
      id: 'l03_q1',
      prompt: 'The equipment totals 18.7 A, and the only verified circuit is rated 15 A. What is the right call?',
      choices: [
        {
          id: 'a_breaker_decides',
          text: 'Plug it all in; the breaker will trip if it is a problem.',
          why: 'A breaker is the last line of protection, not a planning tool. Planning to trip it means planning an overload, and a lost show.',
        },
        {
          id: 'b_more_strips',
          text: 'Add a second power strip on the same circuit to spread the load.',
          why: 'More sockets add no capacity. Every strip on that circuit shares the same 15 A.',
        },
        {
          id: 'c_exceeds',
          text: 'It exceeds the rating. Do not power the combination; move loads only onto capacity the venue has verified.',
          why: 'Right. Moving some loads, such as the lighting, to an independently verified circuit can help. An unknown circuit is a question for the venue’s power lead.',
        },
      ],
      correctId: 'c_exceeds',
    },
    {
      id: 'l03_q2',
      prompt: 'Circuit B has a 20 A breaker, but the equipment runs through a strip rated 15 A. What limits this path?',
      choices: [
        {
          id: 'a_strip',
          text: 'The 15 A strip. The weakest rating in the path sets the limit.',
          why: 'Right. The breaker protects the building wiring; the strip can overheat at a current the breaker allows.',
        },
        {
          id: 'b_breaker',
          text: 'The 20 A breaker, because it protects the whole circuit.',
          why: 'The breaker is sized for the building wiring. It will not trip to protect a strip rated below it.',
        },
        {
          id: 'c_average',
          text: 'Somewhere between the two, about 17.5 A.',
          why: 'Ratings are not averaged. Each part has to carry the current, so the lowest rating governs.',
        },
      ],
      correctId: 'a_strip',
    },
    {
      id: 'l03_q3',
      prompt: 'An amplifier’s brochure lists “2,000 W peak output”. What should its power plan use?',
      choices: [
        {
          id: 'a_divide',
          text: '2,000 W ÷ 120 V = 16.7 A.',
          why: 'Audio output watts are not AC power input, and dividing watts by volts assumes a power factor of 1. The maker’s input current is the number to use.',
        },
        {
          id: 'b_nameplate',
          text: 'The input current on its nameplate or in the maker’s data, plus any start-up information.',
          why: 'Right. Nameplate input current, duty cycle and start-up (inrush) figures describe what the amplifier actually draws from the circuit.',
        },
        {
          id: 'c_double',
          text: 'Double the speakers’ peak watts, to stay cautious.',
          why: 'Guessing from speaker watts gives a number with no link to the real draw, too high or too low. Real ratings replace guesses.',
        },
      ],
      correctId: 'b_nameplate',
    },
  ],
  checkUnit: 'l03_check',
  takeaway:
    'Plan power from real nameplate currents and verified distribution — circuit, cord and strip — never from free sockets or assumptions.',
  // Exact live glossary names only (Comp A check 2026-11-29 + cable lab list 2026-08-15).
  glossary: ['Circuit Breaker', 'Branch circuit', 'Power Factor', 'Inrush Current', 'Voltage Drop'],
  details: [
    {
      title: 'Watts, volt-amperes and power factor',
      body: [
        'For AC equipment, volts × amps (both rms) gives volt-amperes (VA), the apparent power. Real power in watts is VA × the power factor, a number from 0 to 1.',
        'Example: a device drawing 4 A at 120 V takes 480 VA. With a power factor of 0.9, that is 432 W. The same 480 VA at 230 V is about 2.1 A.',
        'Working backward from watts to amps only works when the power factor is known, which is why the maker’s current figure is preferred.',
      ],
    },
    {
      title: 'Continuous loads: a US teaching example',
      body: [
        'In US practice, a continuous load is one whose maximum current is expected to last 3 hours or more. On an ordinary breaker, one common check is: non-continuous amps + 1.25 × continuous amps must not be more than the rating. This is where the often-quoted US 80% figure comes from.',
        'Example: 10 A of continuous load + 3 A of non-continuous load gives 1.25 × 10 + 3 = 15.5 A. That fails an ordinary 15 A example circuit, even though the plain sum is only 13 A.',
        'Exceptions, equipment listings and local rules change this, so it is a teaching case, not a universal 80% cutoff and not a certificate that a load is acceptable.',
      ],
    },
    {
      title: 'Start-up current',
      body: [
        'Some equipment draws a short surge when it is switched on, especially amplifiers, lighting and motorized gear. Switching everything on at once can trip a breaker that would hold the running load.',
        'Makers’ manuals give start-up information and a switch-on order. They still apply after the totals look fine.',
      ],
    },
    {
      title: 'Strips, rack distribution, surge devices and conditioners',
      body: [
        'A power strip adds sockets, not capacity. A rack power distribution unit spreads power inside a rack and has its own rating.',
        'A surge protective device limits voltage spikes; it is not shock protection. A power conditioner may filter noise; it adds no capacity and does not replace a protective earth.',
        'Each one must be rated for the load and suited to where it is used: indoors, outdoors or near water.',
      ],
    },
  ],
  tour: [
    {
      id: 't_drawing',
      anchor: 'ge.03.drawing',
      says: 'Two verified 120 V branch circuits, each running from its breaker through a rated cord and strip to the equipment cards. 230 V systems follow the same idea.',
    },
    {
      id: 't_key',
      anchor: 'ge.03.key',
      says: 'The key names the breaker, the rated cord, the strip, the equipment cards, the existing load and the weakest rating in each path.',
    },
    {
      id: 't_cards',
      anchor: ['ge.03.cards', 'ge.03.circuit'],
      says: 'EQUIPMENT holds six fictional cards with their nameplate current. Tap a card, then use CIRCUIT to send it to A or B.',
    },
    {
      id: 't_settings',
      anchor: ['ge.03.strip_b', 'ge.03.upstream'],
      says: 'B STRIP sets what Circuit B runs through. UPSTREAM says whether every other load on the circuit is known.',
    },
    {
      id: 't_meter',
      anchor: 'ge.03.meter',
      says: 'Each meter compares its circuit’s total with the weakest rating in its path. Its verdict is a comparison of numbers, never a safety certificate.',
    },
    {
      id: 't_checks',
      anchor: 'ge.03.checks',
      says: 'The quick checks come at the end of the page. Answer each one to finish the lesson.',
    },
  ],
  introduces: ['drawing', 'key', 'cards', 'circuit', 'strip_b', 'upstream', 'meter'],
  walkthrough: [
    {
      id: 'place_all_on_a',
      anchor: ['ge.03.cards', 'ge.03.circuit', 'ge.03.meter'],
      do: 'Place all six equipment cards on Circuit A.',
      notice: 'The meter shows 18.7 A of equipment, 20.7 A with the existing load, against 15 A: EXCEEDS.',
      why: 'Every load on a circuit counts, including the ones already there.',
      target: { control: 'state', value: 'all_on_a' },
    },
    {
      id: 'split_circuits',
      anchor: ['ge.03.cards', 'ge.03.circuit', 'ge.03.meter'],
      do: 'Move the subwoofer and the lighting to Circuit B.',
      notice: 'Circuit A falls to 10.7 A and Circuit B carries 10 A; both read “within the stated ratings”.',
      why: 'A separate, verified circuit adds real capacity. A second socket on the same circuit would not.',
      target: { control: 'state', value: 'split' },
    },
    {
      id: 'set_strip_15',
      anchor: ['ge.03.strip_b', 'ge.03.meter'],
      do: 'Switch Circuit B to the 15 A STRIP.',
      notice: 'Circuit B’s limit drops from 20 A to 15 A, even though its breaker has not changed.',
      why: 'The weakest rating in the path sets the limit.',
      target: { control: 'strip_b', value: '15' },
    },
    {
      id: 'set_upstream_unknown',
      anchor: ['ge.03.upstream', 'ge.03.meter'],
      do: 'Set UPSTREAM to UNKNOWN.',
      notice: 'The meter stops showing a total and reads NOT VERIFIED.',
      why: 'An unknown circuit is a question for the venue’s power lead, never a guess.',
      target: { control: 'upstream', value: 'unknown' },
    },
  ],
};
