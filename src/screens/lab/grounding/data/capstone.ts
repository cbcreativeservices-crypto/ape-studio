/**
 * Grounding & Electrical Fundamentals Lab — scored capstone (C01–C15).
 *
 * PURE DATA, zero React. Spec §16 (Downloads/Grounding_Electrical_Lab_Claude_
 * Handoff.md, 2026-11-28) gives each item's correct decision, critical flag and
 * reason; this file words them for the learner.
 *
 * Owner decisions (docs/labs/grounding-electrical/DECISIONS.md):
 *   • D5  — pass = at least 12 of 15 AND all 9 critical (C01–C09) on the same
 *           attempt; unlimited retakes; no timer. Always called the capstone.
 *   • D10 — no person is drawn touching equipment; these are text cards.
 *   • D13 — fixed scenarios, fixed choice order, no shuffling. Scored by the
 *           stable choice id, never by position.
 *
 * All ratings, names and numbers are FICTIONAL teaching examples. Wrong choices
 * are misconceptions to reject, never step-by-step procedures. Learner-text
 * rules: see the header of ../labTypes.ts.
 */
import type { CapstoneItem, Production } from '../labTypes';

export const CAPSTONE_INTRO: {
  title: string;
  productions: Record<Production, { name: string; setting: string; ratings: string[] }>;
} = {
  title: 'Capstone: Setup and Diagnosis',
  productions: {
    studio: {
      name: 'Studio B',
      setting:
        'A small recording studio with a live room and a control room. Today: a vocal session with a condenser mic, then guitar and bass tracking.',
      ratings: [
        'Supply: nominal 120 V / 60 Hz (US).',
        'Control room: one 20 A branch circuit (an example rating), identified by the building manager.',
        'Rack power distributor: rated 15 A, Class I (three-prong NEMA 5-15 plug).',
        'Vocal mic: a condenser that needs phantom power (the P48 switch, which sends a nominal +48 V).',
        'Guitar: passive, about 40 ft (12 m) from the control room.',
        'Interface to powered monitors: balanced line level on 3-pin XLR.',
      ],
    },
    portable_pa: {
      name: 'Riverside Summer Stage',
      setting:
        'A portable PA for an outdoor afternoon show under a canopy. The venue supplies power; rain is forecast.',
      ratings: [
        'Supply: nominal 120 V / 60 Hz (US), two venue outlets on circuits A and B.',
        'Circuit A: 15 A branch (an example rating).',
        'Circuit B: a separate 15 A branch (an example rating) that already carries a 2 A food-vendor load, as the venue power lead (the person in charge of the venue’s electrical power) told you.',
        'Nameplate input currents (fictional): mixer 1.2 A, stage box 0.5 A, two powered speakers 3.5 A each, subwoofer 6 A, stage lighting 4 A.',
        'Power strips: rated 15 A, marked for indoor use only.',
        'Extension cords: rated 15 A, outdoor-rated jackets.',
      ],
    },
    installed_av: {
      name: 'Hillside Community Hall',
      setting:
        'An installed sound system in a hall used for worship services and meetings. Volunteers run it each week.',
      ratings: [
        'Supply: nominal 120 V / 60 Hz (US); the amp rack has its own 20 A branch circuit (an example rating).',
        'Power amplifiers: Class I, with fixed three-prong NEMA 5-15 power cords.',
        'Mixer to amp rack: balanced line level on 3-pin XLR.',
        'Stage lighting: a dimmer rack whose power feeder runs along the stage-left wall.',
        'Projector laptop: unbalanced audio out to the mixer.',
        'Partner hall overseas: nominal 230 V / 50 Hz supply.',
      ],
    },
  },
};

/** Shown on the capstone start and result screens (spec §16: passing never
 *  vouches for a real setup). OPTIONAL extra export — CapstoneItem has no field
 *  for it. */
export const CAPSTONE_DISCLAIMER =
  'These are practice decisions with fictional ratings. Passing shows what you know; it never confirms that a real system is free of hazards. Real work follows the venue, the manufacturer and the qualified people responsible for the power.';

export const CAPSTONE: readonly CapstoneItem[] = [
  // ── C01 · studio · critical ─────────────────────────────────────────────
  {
    id: 'C01',
    production: 'studio',
    critical: true,
    situation:
      'Halfway through a vocal take, the singer says they felt a tingle on their lips from the mic grille, and again when they touched the metal mic stand. You can also hear a faint buzz in the vocal channel.',
    prompt: 'What do you do first?',
    choices: [
      {
        id: 'a_stop',
        text: 'Stop the session. Tell everyone not to touch the mic, the stand or nearby gear, and get the studio’s responsible person to have the power isolated and the gear checked by a qualified person. The singer should get checked by a medical professional',
        why: 'Right. A tingle can mean dangerous voltage on the gear. People come first: stop, keep hands off, and escalate. The buzz waits until a qualified person has found the cause.',
      },
      {
        id: 'b_windscreen',
        text: 'Put a foam windscreen on the mic so the singer’s lips stay off the metal, move the stand away from the rack, and keep recording. A tingle that small is common in studios and stops once nothing metal touches the singer’s lips',
        why: 'A windscreen hides the symptom, not the cause. The metal may still carry dangerous voltage, and the next touch of the stand or grille could be worse.',
      },
      {
        id: 'c_swap_cable',
        text: 'Swap the mic cable and try another input on the mixer to see whether the tingle goes away, then carry on if it does. If the tingle goes away with the new cable, the old cable was the problem, and the rest of the gear is fine to keep using',
        why: 'That is audio troubleshooting while a possible shock hazard is still live. Testing by touch puts the singer in the current path again. Stop first; diagnosis waits.',
      },
      {
        id: 'd_lift_buzz',
        text: 'Use a “cheater” adapter (one that leaves out the ground pin) on the mixer’s power cord to stop the buzz, then carry on with the take. With the ground pin out of the circuit, the buzz stops, and the tingle stops with it',
        why: 'The buzz is not the main problem: the shock is. A cheater adapter removes the protective earth, the path that lets protection act in a fault, so it can make the shock hazard worse.',
      },
    ],
    correctId: 'a_stop',
    rationale: 'A shock at the mic can mean hazardous voltage on the gear, so the session stops, and audio diagnosis waits until a qualified person has checked the gear.',
    lessonRef: 'l11_troubleshooting',
  },

  // ── C02 · installed AV · critical ───────────────────────────────────────
  {
    id: 'C02',
    production: 'installed_av',
    critical: true,
    situation:
      'During the weekly pre-service check, you find that one power amplifier’s cord has its round ground pin broken off. The amp’s label shows it is Class I (it needs that third pin). Last week it powered up and sounded fine.',
    prompt: 'What is the right call?',
    choices: [
      {
        id: 'a_adapter',
        text: 'Plug it in through a two-prong adapter so it fits the outlet, just until the service is over today, then have the plug looked at during the week',
        why: 'The ground pin is the fault path. If a live wire ever touches the metal case, that path lets the breaker or fuse act. Without it, the amp’s metal can become live with no warning to whoever touches it.',
      },
      {
        id: 'b_still_works',
        text: 'Keep using it. It powers up and sounds fine, so the pin isn’t needed for this amp, which has a metal case that grounds it through the rack',
        why: 'Good sound says nothing about the protective path. The ground pin does nothing you can hear until a fault happens, and then it is the thing that protects people. Contact with a metal rack does not replace protective earth (PE); only the ground pin connects the case to PE.',
      },
      {
        id: 'c_remove',
        text: 'Take the amp out of service, tag it so no one uses it, tell the person responsible, and arrange a qualified repair or a replacement',
        why: 'Right. A Class I unit with its fault path broken must not be used. Remove it, prevent use, report it, and let a qualified person repair or replace it.',
      },
    ],
    correctId: 'c_remove',
    rationale: 'A missing ground pin on Class I gear breaks the fault path, so the unit comes out of service until it is properly repaired or replaced.',
    lessonRef: 'l05_faults_protection',
  },

  // ── C03 · portable PA · critical ────────────────────────────────────────
  {
    id: 'C03',
    production: 'portable_pa',
    critical: true,
    situation:
      'Your first plan puts everything on venue circuit A, a 15 A branch in this example: mixer 1.2 A, stage box 0.5 A, two powered speakers at 3.5 A each, subwoofer 6 A and the stage lighting at 4 A. The nameplate currents add up to 18.7 A.',
    prompt: 'What do you do with this plan?',
    choices: [
      {
        id: 'a_try_it',
        text: 'Power it all up. If it is really too much, the breaker will trip at once, and then you will know for sure. A breaker is there to find the limit, so tripping it once or twice does no harm to the wiring, the cords or the gear, and you can just reset it and carry on',
        why: 'A breaker is a last line of protection, not a planning tool. Running over the rating heats cords, strips and connectors, and at a small overload a breaker can take many minutes to trip while that heat builds.',
      },
      {
        id: 'b_redistribute',
        text: 'Don’t power up that combination. Split the loads so each circuit stays within its weakest rating. For example, move the subwoofer and the lighting to circuit B (A then carries 8.7 A) once the venue power lead confirms B is separate and has room for them',
        why: 'Right. 18.7 A is over a 15 A rating. Plan from real ratings and verified circuits, count the loads already there, and ask the venue when you are not sure.',
      },
      {
        id: 'c_next_outlet',
        text: 'Plug the lighting into the next outlet along the wall: a different outlet means a different circuit, so the load is shared between them. Outlets that are far apart are always on separate breakers, so there is no need to ask the venue which circuit each one is on',
        why: 'Outlets side by side often share one breaker, and outlets far apart, even in different rooms, can share one too. Without the venue confirming which circuit it is, the full 18.7 A may still be on the same 15 A branch, overheating it.',
      },
      {
        id: 'd_two_strips',
        text: 'Add a second power strip so the load is split across two strips on circuit A, half on each. Each strip has its own rating, so two strips double what the circuit can carry, and neither strip comes anywhere near its own limit',
        why: 'Two strips on the same circuit still pull 18.7 A through the same 15 A branch. More strips add outlets, not capacity, and the overload heat is still there.',
      },
    ],
    correctId: 'b_redistribute',
    rationale: 'A known 18.7 A draw overloads a 15 A branch, so the combination is not powered on, and loads move only to circuits verified to have room for them.',
    lessonRef: 'l03_distribution',
  },

  // ── C04 · portable PA · critical ────────────────────────────────────────
  {
    id: 'C04',
    production: 'portable_pa',
    critical: true,
    situation:
      'With the subwoofer and the lighting now on circuit B, circuit B’s breaker trips during the first song. The venue resets it, and ten minutes later it trips again. The band wants to keep playing.',
    prompt: 'What is the next step?',
    choices: [
      {
        id: 'a_reset_again',
        text: 'Reset it again and watch it closely. It was probably a one-off surge from the subwoofer when it was first switched on',
        why: 'Two trips is a pattern, not bad luck. The breaker is reporting an overload, a fault or damaged gear. Each reset sends current back into a problem spot that can overheat or arc.',
      },
      {
        id: 'b_bigger_breaker',
        text: 'Ask the venue to fit a bigger breaker on circuit B so it stops tripping, since the gear needs more current than it allows',
        why: 'A breaker is sized to protect the wiring behind it. A larger one lets that wiring overheat without ever tripping: it removes the protection instead of fixing the cause.',
      },
      {
        id: 'c_any_outlet',
        text: 'Plug the gear from circuit B into any other outlet that still has power',
        why: 'That moves an unknown problem, maybe a faulty unit, onto a circuit no one has checked, where it can trip or overheat something else.',
      },
      {
        id: 'd_stop',
        text: 'Stop using circuit B, leave it off, and have the venue power lead find the cause before anything goes back on it',
        why: 'Right. A breaker that trips again and again is telling you something is unresolved. Stop and have the cause investigated by the people responsible for the power.',
      },
    ],
    correctId: 'd_stop',
    rationale: 'Repeated trips mean the protection is reacting to an unresolved problem, so you stop and have the cause investigated.',
    lessonRef: 'l05_faults_protection',
  },

  // ── C05 · portable PA · critical ────────────────────────────────────────
  {
    id: 'C05',
    production: 'portable_pa',
    critical: true,
    situation:
      'Rain has blown under the canopy. The power strip feeding the monitor rig is marked for indoor use only, and it is sitting in a puddle with its lights still on.',
    prompt: 'What do you do?',
    choices: [
      {
        id: 'a_stop',
        text: 'Keep everyone away and don’t touch the strip or the water. Stop that part of the show and have the power to the strip isolated at its source (by you only if you are authorized and can do it without going near the water), then report it to the stage manager and power lead',
        why: 'Right. Water and live power are a shock and fire hazard. Avoid contact, stop, keep everyone clear, have an authorized person (and no one else) isolate the power, and escalate.',
      },
      {
        id: 'b_lift_out',
        text: 'Lift the strip out of the puddle, put it on a dry road case and let it dry while the show goes on. Once it is out of the water the danger is gone, and the strip can stay plugged in for the rest of the set, as long as nobody steps in the puddle',
        why: 'Grabbing a wet, live strip can put your hands in the current path. Do not touch it while it is live, however quick the move seems.',
      },
      {
        id: 'c_towel_bag',
        text: 'Dry it with a towel and cover it with a plastic bag for the rest of the set, since the rain is light. The bag keeps the water off the outlets, and the strip’s lights show that it is still working normally, so the show can carry on until the last song',
        why: 'Drying it means touching a wet, live strip, which can shock you. And an indoor-rated strip is not made for wet places; a bag does not change that.',
      },
      {
        id: 'd_gfci',
        text: 'It is plugged into a GFCI outlet, so nothing can go wrong. Carry on with the set, and check the strip once the show is over and it has dried out. A GFCI makes any wet strip safe to touch, so there is no need to stop the show or bother the power lead or the stage manager',
        why: 'A GFCI can reduce some shock risk, but it does not guarantee protection from every shock, and it cannot make indoor gear suitable for water. The hazard is still there.',
      },
    ],
    correctId: 'a_stop',
    rationale: 'Moisture on live, indoor-rated gear is a shock and fire hazard, so you avoid contact, stop, have an authorized person isolate the power, and escalate.',
    lessonRef: 'l05_faults_protection',
  },

  // ── C06 · installed AV · critical ───────────────────────────────────────
  {
    id: 'C06',
    production: 'installed_av',
    critical: true,
    situation:
      'A buzz comes through the hall speakers whenever the projector laptop’s audio is connected to the mixer. A volunteer suggests putting a three-to-two-prong “cheater” adapter on the amp rack’s power cord to stop it. No one has reported tingles, heat, smells or damage.',
    prompt: 'What is the right response?',
    choices: [
      {
        id: 'a_cheater',
        text: 'Use the cheater adapter just during services, since it stops the buzz and nobody has felt a shock',
        why: 'That removes the protective earth from the whole amp rack. If a fault happens, the metal of every connected unit can become live with nothing to make the breaker act. Noise never justifies it.',
      },
      {
        id: 'b_signal_fix',
        text: 'Leave every power cord’s ground intact and fix the signal path, for example with a purpose-built isolator on the laptop feed',
        why: 'Right. With no hazard found, this buzz is fixed in the signal path (the cables and connections that carry the audio). Protective earth stays connected on every piece of gear, always.',
      },
      {
        id: 'c_other_circuit',
        text: 'Power the amp rack from an outlet on some other circuit so the grounds aren’t shared with the laptop',
        why: 'An outlet no one has verified may not have the capacity for the rack, and moving power around is not a reliable noise fix. It also leaves the real signal-path cause untouched.',
      },
      {
        id: 'd_cut_shield',
        text: 'Cut the shield at one end of the laptop’s audio cable, so the loop is broken without touching the power cords at all',
        why: 'On an unbalanced laptop feed the shield carries the signal’s return, so cutting it can break the audio or make noise worse. Modifying cables is not a beginner fix.',
      },
    ],
    correctId: 'b_signal_fix',
    rationale: 'Noise never justifies defeating protective earth; once no hazard is found, the fix goes in the signal path.',
    lessonRef: 'l08_ground_loops',
  },

  // ── C07 · portable PA · critical ────────────────────────────────────────
  {
    id: 'C07',
    production: 'portable_pa',
    critical: true,
    situation:
      'At load-out in the rain, a crew member has slumped against a powered speaker and its metal stand and is not responding. They appear to still be in contact with the live gear.',
    prompt: 'What do you do?',
    choices: [
      {
        id: 'a_pull_free',
        text: 'Grab them by their clothing and pull them free as fast as you can, because every second of contact with the gear does more harm. Clothing does not carry current, so nothing can reach you as long as you avoid their skin',
        why: 'If current is flowing through them, touching them or their clothing can make you part of the path too. Then there are two people hurt and no one to call for help.',
      },
      {
        id: 'b_push_object',
        text: 'Knock the stand away with a wooden broom handle or another object',
        why: 'Improvised objects can still conduct, especially when wet, and using one is not a rescue method this lab teaches. Stay out of contact with them and the gear until the power is isolated.',
      },
      {
        id: 'c_call',
        text: 'Don’t touch them or the gear. Call emergency services, keep everyone back, and have an authorized person isolate the power at its source. Give first aid only once the power is off, within your training or as the dispatcher tells you',
        why: 'Right. A rescuer who touches the person can become part of the current path. Protect everyone from contact, call for help at once, and have an authorized person isolate the power at its source before anyone touches the person.',
      },
      {
        id: 'd_unplug',
        text: 'Pull the speaker’s plug out of the wet extension cord to cut the power, then check on them. You are not touching them or the stand, so pulling the plug with a bare hand cannot hurt you',
        why: 'Reaching into wet, live gear right beside the person can put you in the path of the electric current. Power must be isolated at its source by an authorized person, not by grabbing connections at the scene.',
      },
    ],
    correctId: 'c_call',
    rationale: 'A rescuer who touches the person can become part of the current path. Do not touch the person or the gear. Call emergency services, keep others away and have an authorized person isolate the power.',
    lessonRef: 'l12_safe_operation',
  },

  // ── C08 · installed AV · critical ───────────────────────────────────────
  {
    id: 'C08',
    production: 'installed_av',
    critical: true,
    situation:
      'The hall is lending a spare playback unit to its partner hall overseas, where the supply is nominally 230 V / 50 Hz. The unit’s label reads “AC 120 V ~ 60 Hz”, with no voltage switch and no 100–240 V marking. Someone packed a travel plug adapter so it will fit the wall outlet there.',
    prompt: 'Can the partner hall use it with the adapter?',
    choices: [
      {
        id: 'a_adapter_fine',
        text: 'Yes. The adapter makes the plug fit, and the unit will adjust to the 230 V supply by itself, the way a phone charger does when you travel, so no other change is needed',
        why: 'A plug adapter only changes the plug’s shape; it does not change the voltage. Nearly twice the rated voltage can overheat or destroy the unit and create a fire or shock hazard.',
      },
      {
        id: 'b_quick_try',
        text: 'Try it briefly on 230 V to see whether it powers up, and unplug it at once if anything looks or smells wrong. A short test cannot damage it, and it tells you whether the unit can take the supply',
        why: 'Even a brief connection at the wrong voltage can damage it at once and start a fire. And “it powered up” never proves the rating matches the supply.',
      },
      {
        id: 'c_reject',
        text: 'No. Don’t connect it to that supply. Send a unit rated for their supply (for example one marked 100–240 V, 50/60 Hz, with a correct local cord), or have them use local equipment',
        why: 'Right. The input rating must match the supply. A 120 V-only unit is incompatible with 230 V, and no plug adapter converts voltage.',
      },
    ],
    correctId: 'c_reject',
    rationale: 'A 120 V-only input is incompatible with a nominal 230 V supply, and a plug adapter does not convert voltage.',
    lessonRef: 'l02_sources_ratings',
  },

  // ── C09 · portable PA · critical ────────────────────────────────────────
  {
    id: 'C09',
    production: 'portable_pa',
    critical: true,
    situation:
      'Before the doors open, you notice a road-case wheel has crushed the extension cord feeding the stage-left monitors. The outer jacket is split and bare copper is showing. The cord is still plugged in and powering the monitors.',
    prompt: 'What do you do?',
    choices: [
      {
        id: 'a_tape',
        text: 'Wrap electrical tape around the split so no copper shows, and keep going until the show is over tonight. Tape rated for electrical work makes the jacket as good as new, so the cord can stay in service after the show too',
        why: 'Tape does not restore crushed insulation or the damaged wires inside. The cord can still shock someone or overheat and start a fire.',
      },
      {
        id: 'b_move_by_hand',
        text: 'Pick the cord up and move it out of the walkway so no one steps on the damaged part, keeping your hands on the jacket well away from the split, and let the show carry on. Replace it after the show',
        why: 'A live, damaged cord is not handled at all: the damage inside the jacket can reach past the split you can see. Keep people off it and get the power cut first.',
      },
      {
        id: 'c_still_works',
        text: 'Leave it where it is. The monitors still have power, so the wires inside the cord must still be fine, whatever the jacket looks like. A split jacket is only a matter of looks while the power still works',
        why: 'Working power says nothing about the damage. Exposed copper is a shock hazard to anyone who touches it, and crushed wires can overheat.',
      },
      {
        id: 'd_remove',
        text: 'Keep everyone off the cord and don’t handle any part of it while it is live. Have its power cut at the source by someone authorized, then take the cord out of service, tag it, and replace it with an intact cord of the right rating',
        why: 'Right. No one handles a damaged cord while it is live. Someone authorized cuts the power at the source first. Then the cord is taken out of service, tagged and replaced.',
      },
    ],
    correctId: 'd_remove',
    rationale: 'A crushed cord with an exposed conductor is a shock and fire hazard, so no one handles it while it is live: the power is cut first, and then the cord comes out of service.',
    lessonRef: 'l05_faults_protection',
  },

  // ── C10 · studio · ordinary ─────────────────────────────────────────────
  {
    id: 'C10',
    production: 'studio',
    critical: false,
    situation:
      'You are choosing the cables for the balanced line-level feed from the interface outputs to the powered monitors, using standard 3-pin XLR cables.',
    prompt: 'On a standard balanced XLR cable, how is the shield (pin 1) connected?',
    choices: [
      {
        id: 'a_both_ends',
        text: 'Continuous through the cable and connected at both ends, pin 1 to pin 1',
        why: 'Right. The standard balanced cable carries its shield to pin 1 at both ends, so each device can connect the shield to its chassis right where the cable enters. That gives the best shielding.',
      },
      {
        id: 'b_one_end',
        text: 'Connected at one end only: that is the standard way to prevent hum',
        why: 'One-end shields are a rare, documented special case for some older line-level installations, not the default. They are not guaranteed to help and can make radio interference worse.',
      },
      {
        id: 'c_no_shield',
        text: 'No shield is needed, because a balanced line cancels all noise by itself',
        why: 'Balanced rejection is real but not perfect. The shield still guards against electric-field and radio pickup, and the gear is designed around it being there.',
      },
      {
        id: 'd_shell',
        text: 'Connected to the connector’s metal shell instead of pin 1',
        why: 'Pin 1 and the shell are different contacts. The standard cable carries its shield on pin 1; how the shell is treated varies and is not a universal rule.',
      },
    ],
    correctId: 'a_both_ends',
    rationale: 'Standard balanced cables keep the shield continuous to pin 1 at both ends, so each device can take the shield to its chassis where the cable enters, and the shielding works well.',
    lessonRef: 'l07_shields_phantom',
  },

  // ── C11 · studio · ordinary ─────────────────────────────────────────────
  {
    id: 'C11',
    production: 'studio',
    critical: false,
    situation:
      'The condenser vocal mic gives no sound with phantom power (P48) switched on. You unplug the cable and check it on a cable tester. The tester shows pin 1 as open: pin 1 does not connect from one end of that XLR cable to the other.',
    prompt: 'What is the best fix?',
    choices: [
      {
        id: 'a_more_gain',
        text: 'Turn up the preamp gain. Condenser mics are just quiet, and this one needs more gain than most. Some hiss at high gain is normal for this kind of mic, and no one will notice it once the band starts playing',
        why: 'The mic is not quiet; it has no power. Phantom power returns through pin 1, so with pin 1 open the mic gets nothing, and more gain only adds noise.',
      },
      {
        id: 'b_known_good',
        text: 'Mute the channel, switch phantom off as the manuals say, swap in a known-good XLR cable, label the faulty one and set it aside, then turn phantom back on in the order the mixer’s and the mic’s manuals give',
        why: 'Right. Phantom power needs its return through pin 1. A known-good cable restores that path, and following the manufacturer’s order protects ears and gear.',
      },
      {
        id: 'c_line_adapter',
        text: 'Use an XLR-to-TRS adapter and plug the mic into a line input instead, which does not need phantom power. A line input has less noise, so the mic should come through clearly there, even with the same cable',
        why: 'A line input does not supply phantom power, and an adapter does not fix the open pin 1. The mic still gets no power.',
      },
    ],
    correctId: 'b_known_good',
    rationale: 'An open pin 1 interrupts the phantom power return path, so a known-good cable restores it. Switching phantom power in the manufacturer’s order protects ears and gear.',
    lessonRef: 'l07_shields_phantom',
  },

  // ── C12 · studio · ordinary ─────────────────────────────────────────────
  {
    id: 'C12',
    production: 'studio',
    critical: false,
    situation:
      'The passive guitar runs over a 40 ft (12 m) unbalanced instrument cable from the live room into an instrument input in the control room. The sound has hum and a dull top end.',
    prompt: 'Which setup is the better choice?',
    choices: [
      {
        id: 'a_thicker_ts',
        text: 'Swap to a thicker TS instrument cable for the same 40 ft run, to cut the hum and the loss',
        why: 'It is still a long unbalanced run from a high-impedance source, so it still picks up hum and still dulls the top end.',
      },
      {
        id: 'b_xlr_adapters',
        text: 'Put TS-to-XLR adapters on both ends so the line becomes balanced all the way',
        why: 'An adapter changes the connector, not the circuit. The guitar’s signal is still unbalanced and still high-impedance.',
      },
      {
        id: 'c_di',
        text: 'Put a compatible DI box near the guitar and run a balanced XLR line to a mic input',
        why: 'Right. The DI matches the guitar’s high-impedance output and turns it into a balanced, lower-impedance signal that travels the long run with much better noise rejection.',
      },
      {
        id: 'd_straight_mic',
        text: 'Plug the guitar straight into a mic input using an adapter, for more gain',
        why: 'A mic input is a poor match for a passive guitar’s impedance, so the guitar sounds thin and dull, and the long unbalanced run is still there picking up hum.',
      },
    ],
    correctId: 'c_di',
    rationale: 'A compatible DI and a balanced run improve noise rejection and match the guitar’s impedance.',
    lessonRef: 'l06_balanced',
  },

  // ── C13 · installed AV · ordinary ───────────────────────────────────────
  {
    id: 'C13',
    production: 'installed_av',
    critical: false,
    situation:
      'A new choir mic line has to reach the stage box. The easiest path runs for about 25 ft (7.5 m) right alongside the dimmer rack’s power feeder on the stage-left wall.',
    prompt: 'Which route do you choose?',
    choices: [
      {
        id: 'a_bundle',
        text: 'Run it alongside the feeder and tie the two together, so the run stays tidy and easy to trace',
        why: 'A long, close parallel run beside a dimmer feeder is the most likely way to pick up buzz. Tying them together makes the coupling worse.',
      },
      {
        id: 'b_shield_enough',
        text: 'Run it alongside. The cable’s shield blocks all interference, so the feeder makes no difference',
        why: 'A shield helps against electric-field pickup, but it does not stop low-frequency magnetic coupling from a feeder carrying current. Distance still matters.',
      },
      {
        id: 'c_same_conduit',
        text: 'Pull it through the same conduit as the dimmer feeder, where it is protected from damage',
        why: 'Audio and power cables in one conduit are a safety problem first: electrical rules generally keep signal cables out of a conduit that carries power wiring. It is also the closest parallel run possible, so the mic line would pick up the most buzz.',
      },
      {
        id: 'd_separate',
        text: 'Take a separate route the building allows, and if it must cross the feeder, cross once near a right angle',
        why: 'Right. Separation and short, near-right-angle crossings reduce coupling. In a permanent installation, the route also has to be one the building allows; if none is available, escalate.',
      },
    ],
    correctId: 'd_separate',
    rationale: 'A separated route or a short, near-right-angle crossing, where allowed, reduces coupling from the dimmer feeder.',
    lessonRef: 'l09_routing',
  },

  // ── C14 · studio · ordinary ─────────────────────────────────────────────
  {
    id: 'C14',
    production: 'studio',
    critical: false,
    situation:
      'A hum appears on the bass DI channel. The analyzer shows a peak at 60 Hz (it would be 50 Hz on a 50 Hz supply). The hazard check is done: no one has reported tingles, heat, smells or damaged cords.',
    prompt: 'What does the 60 Hz peak tell you?',
    choices: [
      {
        id: 'a_proves_loop',
        text: 'It proves there is a ground loop somewhere between the bass DI box and the mixer. Swap the bass DI box for another one and the 60 Hz peak will go away for good',
        why: 'A 60 Hz peak is evidence, not proof. Magnetic pickup from a transformer or power cable, a faulty connection or a hum in the source can all show the same peak.',
      },
      {
        id: 'b_clue',
        text: 'It is a clue that something power-related is involved. With the hazard check done, mute, disconnect what the test does not need, and change one thing at a time to find the source',
        why: 'Right. A peak at the power-line frequency narrows the search but does not name the cause. Change one thing at a time, and only after the hazard check.',
      },
      {
        id: 'c_eq_it_out',
        text: 'Nothing useful. Just turn 60 Hz down with an EQ and move on to the next channel, since a narrow cut removes the hum completely without changing how the bass sounds',
        why: 'Turning one frequency down with EQ hides it; the cause is still there, and hum usually has harmonics too. You also lose the clue about what is going wrong.',
      },
    ],
    correctId: 'b_clue',
    rationale: 'A 60 Hz peak has several possible sources, so it is a clue to follow with one-variable tests after the hazard check.',
    lessonRef: 'l10_hum_buzz',
  },

  // ── C15 · installed AV · ordinary ───────────────────────────────────────
  {
    id: 'C15',
    production: 'installed_av',
    critical: false,
    situation:
      'A new volunteer traces the system and points out that the mixer and the amp rack both connect to protective earth and are also joined by the XLR shields: a ground loop. The system is quiet, and nobody has reported tingles, heat or damage.',
    prompt: 'What does this loop tell you?',
    choices: [
      {
        id: 'a_no_conclusion',
        text: 'On its own, nothing: a loop does not prove noise or a defect. Leave the protective earth untouched and act only if a symptom shows up',
        why: 'Right. Many healthy systems have loops and stay quiet. The loop alone is not a fault, and protective earth is never disturbed to “fix” it.',
      },
      {
        id: 'b_lift_grounds',
        text: 'It is a defect. Use cheater adapters (adapters that leave out the ground pin) on the amps to break the loop before it causes hum',
        why: 'Cheater adapters remove the protective earth, the path that lets protection act in a fault. That turns a quiet, working system into a shock risk. Protective earth is never lifted.',
        dangerous: true,
      },
      {
        id: 'c_quiet_means_ok',
        text: 'Because the system is quiet, its electrical protection has been proven to be in order',
        why: 'Quiet is not proof of anything electrical. Sound tells you nothing about whether the protective earth, cords and protection devices are intact.',
      },
      {
        id: 'd_cut_shields',
        text: 'Cut the shield at one end of every cable to be sure the loop is gone',
        why: 'Standard balanced cables keep the shield at both ends. Cutting them can make radio interference worse, may not remove every loop, and modifying cables is not a beginner fix.',
      },
    ],
    correctId: 'a_no_conclusion',
    rationale: 'A loop alone is not proof of noise or a hazard, and protective earth is never disturbed to deal with it.',
    lessonRef: 'l08_ground_loops',
  },
];
