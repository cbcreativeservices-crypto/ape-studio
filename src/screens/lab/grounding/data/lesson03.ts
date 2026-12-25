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
    'Sound and lighting gear share a limited amount of current. A power plan starts from real ratings and verified circuits, never from how many outlets are free.',
  points: [
    'An outlet is not a circuit. Several outlets, even in different rooms, can share one breaker (the automatic switch that cuts the power when a circuit carries too much current), and every load on that circuit counts, including ones you did not plug in.',
    'Plan from the input current printed on each device’s rating label (its nameplate), in amps. An amplifier’s audio output watts are not its AC power draw, and a speaker’s peak watt figure cannot be turned into the current it draws from the wall.',
    'For AC equipment, volts times amps gives volt-amperes (VA). Real watts are VA times the power factor, a number from 0 to 1 that depends on the equipment. So dividing watts by volts gives the right amps only when the power factor is 1. That is why the maker’s current figure and its start-up information come first. Start-up (inrush) current is the short surge some gear draws at the moment it is switched on.',
    'The weakest rating in the path sets the limit: the circuit, a power strip, an extension cord or a connector. A 15 A strip on a 20 A circuit is still a 15 A path.',
    'Cords and reels have limits too: long runs lose voltage, and a coiled reel under heavy load can overheat, so follow the maker’s rating. Power strips are never plugged one into another (daisy-chained), and power distribution is never put together from whatever cords and strips are at hand. An ordinary power strip plugs straight into a wall outlet, not into an extension cord, unless its maker’s instructions allow it.',
  ],
  figure: {
    caption:
      'A conceptual drawing (not a wiring guide) of two verified 120 V branch circuits (each is the wiring fed by one breaker); 230 V systems follow the same idea. Each circuit runs from its breaker through the venue’s rated feed to a strip or distribution unit, and on to equipment cards showing nameplate current. A meter beside each circuit compares its total with the weakest rating in its path.',
    key: [
      'Breaker (circuit rating, A)',
      'Circuit A / Circuit B',
      'Rated feed (A)',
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
      'A fictional US 120 V venue. The venue’s power lead (the person in charge of the venue’s electrical power) has verified two branch circuits and listed every rating in each path. Circuit A already carries a known 2 A load. Place the equipment cards and watch each total against its weakest rating. The verdict reads “within the stated ratings” or “exceeds”: a comparison of numbers, never a safety certificate.',
    controls: [
      {
        id: 'cards',
        label: 'EQUIPMENT',
        note: 'Six fictional cards: mixer 1.2 A, stage box 0.5 A, two speakers 3.5 A each, subwoofer 6 A, lighting 4 A. Pick A or B with CIRCUIT, then tap a card to put it on that circuit. Tapping a placed card moves it there.',
      },
      { id: 'circuit', label: 'CIRCUIT', note: 'Tap key: A or B, the circuit the next card you tap goes on. Picking A or B does not move any card.' },
      {
        id: 'strip_b',
        label: 'B STRIP',
        note: 'Tap key: 20 A DISTRIBUTION or 15 A STRIP on Circuit B.',
      },
      {
        id: 'upstream',
        label: 'UPSTREAM',
        note: 'Tap key: VERIFIED or UNKNOWN. It sets whether every other load on the circuit is known.',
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
        label: 'Mixer, stage box, two speakers and subwoofer',
        caption:
          'These five cards total 14.7 A, which looks as if it fits under 15 A. With the known 2 A load, Circuit A carries 16.7 A and exceeds its rating. Existing loads always count.',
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
          'Circuit B’s breaker is 20 A, but this strip is rated 15 A, so the path is a 15 A path. The 10 A on it is within the stated ratings; moving both speakers here too (17 A) would exceed the strip’s rating even though it is under the breaker’s.',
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
          'No one has confirmed what else is on these circuits. Both meters show NOT VERIFIED instead of a total, because a total without every load would be a guess.',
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
          text: 'Plug it all in; the breaker will trip if it is a problem, and that is what it is for',
          why: 'A breaker is the last line of protection, not a planning tool. Planning to trip it means planning an overload, and a lost show.',
        },
        {
          id: 'b_more_strips',
          text: 'Add a second power strip on the same circuit to spread the load across more outlets',
          why: 'More outlets add no capacity. Every strip on that circuit shares the same 15 A.',
        },
        {
          id: 'c_exceeds',
          text: 'Do not power the whole combination; move loads only onto capacity the venue has verified',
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
          text: 'The 15 A strip. The weakest rating in the path sets the limit',
          why: 'Right. The breaker protects the building wiring; the strip can overheat at a current the breaker allows.',
        },
        {
          id: 'b_breaker',
          text: 'The 20 A breaker. It protects the whole circuit, strip included',
          why: 'The breaker is sized for the building wiring. It will not trip to protect a strip rated below it.',
        },
        {
          id: 'c_average',
          text: 'Somewhere between the two. The average is about 17.5 A',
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
          text: '16.7 A, from dividing the brochure’s 2,000 W by the 120 V supply',
          why: 'Audio output watts are not AC power input, and dividing watts by volts assumes a power factor of 1. The maker’s input current is the number to use.',
        },
        {
          id: 'b_nameplate',
          text: 'The input current from its nameplate or the maker’s data, plus start-up information',
          why: 'Right. Nameplate input current and start-up (inrush) figures describe what the amplifier actually draws from the circuit.',
        },
        {
          id: 'c_double',
          text: 'Double the speakers’ peak watts and divide by the voltage, to stay cautious',
          why: 'Guessing from speaker watts gives a number with no link to the real draw. It can be too high or too low, so use the real ratings instead.',
        },
      ],
      correctId: 'b_nameplate',
    },
  ],
  checkUnit: 'l03_check',
  takeaway:
    'Plan power from real nameplate currents and verified distribution (circuit, feed and strip), never from free outlets or assumptions.',
  // Exact live glossary names only (Comp A check 2026-11-29 + cable lab list 2026-08-15).
  glossary: ['Circuit Breaker', 'Branch circuit', 'Power Factor', 'Inrush Current', 'Voltage Drop'],
  details: [
    {
      title: 'Watts, volt-amperes and power factor',
      body: [
        'For AC equipment, volts times amps gives volt-amperes (VA), the apparent power. Real power in watts is VA × the power factor, a number from 0 to 1.',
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
        'Makers’ manuals give start-up information and a switch-on order. Follow them even when the totals look fine.',
      ],
    },
    {
      title: 'Strips, rack distribution, surge devices and conditioners',
      body: [
        'A power strip adds outlets, not capacity. A rack power distribution unit spreads power inside a rack and has its own rating.',
        'A surge protective device limits voltage spikes; it is not shock protection. A power conditioner may filter noise; it adds no capacity and does not replace a protective earth.',
        'Each one must be rated for the load and suited to where it is used: indoors, outdoors or near water.',
      ],
    },
  ],
  tour: [
    {
      id: 't_drawing',
      anchor: 'ge.03.drawing',
      says: 'The drawing shows two separate circuits, A and B. Each one runs from its breaker through a rated feed to a strip or distribution unit, and each part has a rating in A (amperes).',
    },
    {
      id: 't_key',
      anchor: 'ge.03.key',
      says: 'The key names the breaker, the feed, the strip, the equipment cards, the existing load and the weakest rating.',
    },
    {
      id: 't_cards',
      anchor: ['ge.03.cards', 'ge.03.circuit'],
      says: 'EQUIPMENT holds six fictional cards, each with the current printed on its rating label. CIRCUIT picks A or B. Tap a card to put it on the picked circuit.',
    },
    {
      id: 't_settings',
      anchor: ['ge.03.strip_b', 'ge.03.upstream'],
      says: 'B STRIP sets what Circuit B runs through: a 20 A distribution unit or a 15 A strip. UPSTREAM says whether every other load on the circuit is known.',
    },
    {
      id: 't_meter',
      anchor: 'ge.03.meter',
      says: 'Each meter compares the total current on its circuit with the weakest rating in its path. That is only a comparison of numbers, never a safety certificate.',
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
      do: 'Tap EQUIPMENT, then tap each of the six cards to put it on Circuit A.',
      notice: 'The Circuit A meter reads 20.7 A against a 15 A rating: EXCEEDS. That is 18.7 A of equipment plus the 2 A load that was already on the circuit.',
      why: 'Every load on a circuit counts, including the loads that were already there.',
      target: { control: 'state', value: 'all_on_a' },
    },
    {
      id: 'split_circuits',
      anchor: ['ge.03.cards', 'ge.03.circuit', 'ge.03.meter'],
      do: 'Tap CIRCUIT and pick B. Then tap EQUIPMENT and tap SUBWOOFER and LIGHTING to move them to Circuit B. Leave the other four cards on Circuit A.',
      notice: 'Circuit A falls to 10.7 A and Circuit B carries 10 A. Both meters read WITHIN THE STATED RATINGS.',
      why: 'A separate circuit that the venue has verified adds real capacity. A second outlet on the same circuit would add none.',
      target: { control: 'state', value: 'split' },
    },
    {
      id: 'set_strip_15',
      anchor: ['ge.03.strip_b', 'ge.03.meter'],
      do: 'Tap B STRIP and pick 15 A STRIP.',
      notice: 'The limit for Circuit B drops from 20 A to 15 A, although its breaker is still a 20 A breaker.',
      why: 'The weakest rating in the path sets the limit. A strip can overheat at a current its breaker still allows.',
      target: { control: 'strip_b', value: '15' },
    },
    {
      id: 'set_upstream_unknown',
      anchor: ['ge.03.upstream', 'ge.03.meter'],
      do: 'Tap UPSTREAM and pick UNKNOWN.',
      notice: 'The meters stop showing a total and read NOT VERIFIED.',
      why: 'A total that leaves out unknown loads would be a guess. An unknown circuit is a question for the person in charge of the venue’s power.',
      target: { control: 'upstream', value: 'unknown' },
    },
  ],
};
