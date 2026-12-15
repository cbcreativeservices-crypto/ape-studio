/**
 * Electronics Workbench Lab — Lesson 18, "Soldering and connector
 * workmanship" (spec §10 Lesson 18; plan §4 row 18; DECISIONS E14, E22).
 * Pure data, zero React. Builder DATA-E (TAG DATAE), 2026-12-14.
 *
 * PAGE: decision cards (`interaction.kind: 'cards'`), eight cards. Each card
 * has one drawing: a joint seen from the side, a connector, or the bench
 * before work starts. NO person and NO hands are drawn (E14): the drawings
 * show the joint, the pad, the lead, the wire, the iron in its stand and the
 * fume extractor.
 *
 * HARD RULES kept (E22, spec §3 and §10): no temperatures, no seconds, no
 * "hold for N", no universal recipe. The lesson teaches what to look for and
 * what to check; the iron setting and the time on the joint depend on the
 * solder, the parts and the makers' instructions. A joint's look is a clue,
 * not proof (lead-free solder can look dull and still be sound). Lead-free
 * solder still makes fumes. A screen is not practice with a real iron
 * (knowledge, never a skill claim). Never soldering inside powered equipment;
 * no wall-power connectors anywhere.
 *
 * Cards (id: what the drawing shows: right choice):
 *   e18_card_good        good joint, dull lead-free surface      a_good
 *   e18_card_bridge      solder bridge across two chip pads      b_bridge
 *   e18_card_little      too little solder, gap round the lead   c_rework
 *   e18_card_ball        ball on the lead, pad bare              a_rework
 *   e18_card_lifted      lifted pad, cracked track               c_stop
 *   e18_card_setup       bench before work (CRITICAL)            c_stop
 *   e18_card_connectors  XLR cups (back view) + TS plug          b_right
 *   e18_card_test        meter test finds a stray strand 2–3     b_redo
 *
 * START: no card answered.
 * TASK DONE WHEN: every one of the eight cards has its right choice picked
 *   (the critical card e18_card_setup included). Unit `e18_joints`.
 * Guide steps target `{ control: <card id>, value: <choice id> }` and carry
 *   `showMe: false` (a card choice is always the learner's own). No KEEP
 *   lines: every NOTICE describes the card's own drawing, true in any state.
 */
import type { ElectronicsLessonDef } from '../labTypes';

export const LESSON_18: ElectronicsLessonDef = {
  id: 'e18_soldering',
  num: 18,
  section: 'E',
  title: 'Soldering and connector workmanship',
  purpose:
    'You’ll see what a good solder joint looks like, what the common faults look like, and how a meter check confirms what your eyes suggest.',
  points: [
    'A solder joint joins a part’s lead (its wire leg) to a pad (the copper ring on the board), so current can pass and the part stays in place. When melted solder flows out and clings to the metal, that is called wetting. In a good joint the solder has wetted both the pad and the lead and follows their shape.',
    'Flux is a cleaning chemical inside most solder wire that helps the solder flow. The right iron setting, the right tip and how long the iron stays on a joint depend on the solder, the parts and the makers’ instructions. No single setting is right for every joint.',
    'How a joint looks is a clue, not proof. Lead-free solder can look dull and still be sound. A meter check, with the work unplugged from everything, confirms that each connection is there and that nothing is joined that should not be.',
    'Soldering makes fumes, mostly from the flux, with lead-free solder too. Before the first joint: fume extraction at the joint, eye protection, the iron in its stand whenever it is not in use, and no food or drink at the bench. Read the safety sheet that comes with the solder, and wash your hands when you finish. Never solder inside equipment that is plugged in or switched on.',
    'On an XLR connector, pin 1 is the shield (the braid or foil wrapped around the inner wires) and pins 2 and 3 carry the signal pair (the two inner wires that carry the signal). On a TS plug (tip and sleeve), the tip carries the signal and the sleeve is the shield and the return. Pin numbers are molded into the connector: read them there.',
    'Sorting these drawings gives you knowledge of what to look for and what to check. Working with a real iron takes practice with a real iron, with training and supervision.',
  ],
  figure: {
    caption:
      'Close-up drawings of solder joints on a circuit board, each seen from the side, with the pad, the lead and the solder. A bench drawing shows the iron, its stand and a fume extractor. The connector drawings show the rear of a cable’s female XLR connector and an opened TS plug, with the small cups the wires are soldered into.',
    key: [
      'PAD: the copper ring on the board that the joint is made on',
      'LEAD: the part’s wire leg, through a hole in the board',
      'SOLDER: the metal that joins the lead to the pad',
      'TRACK: a copper path on the board',
      'PART: the part the lead belongs to, here a resistor, under the board',
      'IRON IN STAND: the soldering iron parked in its holder',
      'EXTRACTOR: the fume extractor, drawing fumes away from the joint',
      'CUP: a small cup on a connector pin that a wire is soldered into',
      '1, 2, 3: XLR pin numbers, as molded into the connector',
      'FRONT, REAR: which side of a connector a drawing shows: the front plugs in, and the rear is where the wires are soldered',
      'TIP, SLEEVE: the two parts of a TS plug',
      'STRAND: one thin wire of a stranded cable',
      'METER, PROBE: the meter and its two test probes. On continuity, the red lead goes in the VΩ jack and the black lead in COM (the A jack is for current), and the meter beeps when the probe tips touch two points that connect',
    ],
  },
  model:
    'MODEL: drawings of joints and connectors, not photographs, and no real iron. Each drawing shows one clear fault or none; a real joint can have several faults at once.',
  interaction: {
    kind: 'cards',
    unit: 'e18_joints',
    intro:
      'Each card has one drawing: a joint, a connector, or the bench before work starts. Read the card, look at the drawing, and pick what you would do. The reason appears after you pick.',
    cards: [
      {
        id: 'e18_card_good',
        title: 'Joint on a resistor lead',
        details: [
          'The drawing shows one resistor lead through its pad, cut through the middle and seen from the side.',
          'The solder has flowed out across the whole pad and up the lead in a smooth, low slope that follows the shape of the lead.',
          'The surface is dull, not shiny. This board uses lead-free solder.',
        ],
        choices: [
          {
            id: 'a_good',
            text: 'It shows the signs of a good joint. Confirm it with the meter, as every joint is confirmed.',
            why: 'Right. The solder flowed onto both the pad and the lead and follows their shape: that is what a good joint looks like. Lead-free solder often looks dull. The look is a clue; the meter check confirms the connection.',
          },
          {
            id: 'b_more',
            text: 'Add solder until it forms a round dome over the lead.',
            why: 'More solder does not make a stronger joint. A round dome can hide a lead that never joined the pad, and extra solder can run across to a neighboring pad.',
          },
          {
            id: 'c_dull',
            text: 'Redo it: a dull surface always means a bad joint.',
            why: 'A dull surface on its own is not a fault. Lead-free solder can look dull and still be sound. Judge the shape and the flow onto the pad and the lead, then check with the meter.',
          },
        ],
        correctId: 'a_good',
      },
      {
        id: 'e18_card_bridge',
        title: 'Two pads side by side',
        details: [
          'The drawing shows two neighboring pads in a chip’s row of pins.',
          'One blob of solder runs from the first pad across the gap to the second pad.',
          'On the schematic, these two pins go to different places.',
        ],
        choices: [
          {
            id: 'a_ok',
            text: 'Leave it: the pins are close together anyway, so a little solder between them does no harm.',
            why: 'The blob is a solder bridge. It joins two pins that the schematic keeps apart, which makes a short circuit (an unwanted connection). A short can stop the circuit working or damage a part.',
          },
          {
            id: 'b_bridge',
            text: 'A solder bridge. Remove the extra solder so the pads stand apart, then check with the meter that the two pins are no longer joined.',
            why: 'Right. The bridge joins two pins the schematic keeps separate. Once the extra solder is removed, the meter confirms that the two pins no longer connect.',
          },
          {
            id: 'c_scrape',
            text: 'Scrape the board between the pads with a knife until they look apart.',
            why: 'Scraping can cut tracks and lift pads, and a gap that looks clear is not proof. The extra solder is removed, and the meter confirms the pins are apart.',
          },
        ],
        correctId: 'b_bridge',
      },
      {
        id: 'e18_card_little',
        title: 'Joint with a gap',
        details: [
          'The drawing shows a lead through its pad. Solder covers only one side of the pad.',
          'On the other side there is a gap between the lead and the pad, and the hole around the lead is not filled.',
        ],
        choices: [
          {
            id: 'a_neat',
            text: 'Good: a small joint is a neat joint.',
            why: 'A neat joint still has solder all the way around the lead and across the pad. With a gap on one side, the joint is weak and can crack or lose contact.',
          },
          {
            id: 'b_beeps',
            text: 'Fine, if the meter beeps between the lead and the pad.',
            why: 'A joint with too little solder can pass a meter check today and fail later, when the board warms up, cools down or gets shaken. The meter check comes after the joint looks right, not instead of it.',
          },
          {
            id: 'c_rework',
            text: 'Too little solder. Rework it so the solder flows all the way around the lead and across the whole pad, then check it with the meter.',
            why: 'Right. The gap means the solder never reached all of the pad and the lead. After the rework, the meter confirms the connection.',
          },
        ],
        correctId: 'c_rework',
      },
      {
        id: 'e18_card_ball',
        title: 'Solder ball on a lead',
        details: [
          'The drawing shows a round ball of solder sitting on the lead, just above the pad.',
          'The pad around the lead is bare copper. The solder did not flow onto the pad.',
        ],
        choices: [
          {
            id: 'a_rework',
            text: 'The solder never flowed onto the pad, so the lead and the pad may not be joined. Rework it so the solder flows onto both, then test it.',
            why: 'Right. Solder flows onto metal that is clean and hot enough. A bare pad under a ball often means the pad was not heated, or was dirty. After the rework, the meter check confirms the joint.',
          },
          {
            id: 'b_touching',
            text: 'Fine: the solder touches the lead, so current can pass.',
            why: 'The ball is stuck to the lead only. With bare copper under it, the pad may not be connected at all, or only loosely.',
          },
          {
            id: 'c_another',
            text: 'Add a second ball on top to make it stronger.',
            why: 'More solder on the lead does not join the lead to the pad. The solder has to flow onto the pad as well.',
          },
        ],
        correctId: 'a_rework',
      },
      {
        id: 'e18_card_lifted',
        title: 'Pad standing off the board',
        details: [
          'The drawing shows a pad that has come away from the board. The pad stands up with the lead, and a thin gap shows under the pad.',
          'The track that leads to the pad has a crack where the copper bends up.',
        ],
        choices: [
          {
            id: 'a_push',
            text: 'Heat the pad again and press it back down onto the board.',
            why: 'More heat and pressure make a lifted pad worse: the pad can tear off completely. The cracked track can also stay open even when the pad looks flat.',
          },
          {
            id: 'b_fine',
            text: 'Fine: the lead is still soldered to the pad.',
            why: 'The pad is no longer bonded to the board, and the cracked track may not connect at all. A joint on a lifted pad cannot be trusted.',
          },
          {
            id: 'c_stop',
            text: 'A lifted pad with a cracked track. Stop working on that spot and report it; someone qualified for that board decides the repair, using the maker’s information.',
            why: 'Right. The copper has torn away from the board. Repairing a lifted pad and its track is a separate job, done to the method the maker or a repair technician gives, and checked with the meter afterward.',
          },
        ],
        correctId: 'c_stop',
      },
      {
        id: 'e18_card_setup',
        title: 'Before the first joint',
        details: [
          'The drawing shows the bench before work starts.',
          'The iron’s station is switched on, its lamp lit, and the iron is lying on the bench, not in its stand.',
          'The fume extractor is switched off and points away from the board.',
          'An open drink sits next to the board, and the eye protection is still in its case.',
        ],
        choices: [
          {
            id: 'a_start',
            text: 'Start soldering: it is only three joints, and a window is open.',
            why: 'Never. Flux fumes come off at the joint from the first moment, and an open window does not reliably carry them away from your face. An iron lying loose on the bench can burn you or the bench.',
            dangerous: true,
          },
          {
            id: 'b_lead_free',
            text: 'Start: this is lead-free solder, and lead-free solder makes no fumes.',
            why: 'Lead-free solder still makes fumes, because the fumes come mostly from the flux inside the solder wire. Fume extraction is needed with every kind of solder.',
            dangerous: true,
          },
          {
            id: 'c_stop',
            text: 'Stop and set up first: iron in its stand, fume extractor on and drawing from the joint, eye protection on, drink off the bench.',
            why: 'Right. The setup comes before the first joint, not after it. Fumes start with the first joint, a loose iron burns, and solder or flux can get into food or drink. Wash your hands when you finish.',
          },
        ],
        correctId: 'c_stop',
        critical: true,
      },
      {
        id: 'e18_card_connectors',
        title: 'Wiring an XLR and a TS plug',
        details: [
          'The drawing shows the cable’s female XLR connector (the end with three holes) from the rear, where the wires are soldered into small cups, and a TS plug (tip and sleeve) opened up.',
          'The XLR’s pin numbers are molded into the connector beside each cup.',
          'A wiring chart beside it shows the same connector from the front, the side that plugs in.',
        ],
        choices: [
          {
            id: 'a_chart',
            text: 'Match the cups to the front-view chart: the pins sit in the same places from the back.',
            why: 'Seen from the back, the layout is mirrored left to right, so a front-view chart can put a wire on the wrong cup. Read each number where it is molded on the connector.',
          },
          {
            id: 'b_right',
            text: 'Read each pin number where it is molded: the shield goes to pin 1, the signal pair to pins 2 and 3. On the TS plug, the signal goes to the tip and the shield to the sleeve.',
            why: 'Right. Pin 1 is the shield and pins 2 and 3 carry the signal pair. A TS plug has two parts: the tip for the signal, the sleeve for the shield and the return.',
          },
          {
            id: 'c_any',
            text: 'Any order works, as long as both ends of the cable are wired the same way.',
            why: 'Matching ends only make the cable pass a pin-to-pin test. Every cable follows the same pin plan, with the shield on pin 1, so that it works with every other cable and connector.',
          },
        ],
        correctId: 'b_right',
      },
      {
        id: 'e18_card_test',
        title: 'Testing the finished cable',
        details: [
          'The new XLR cable is unplugged from everything, at both ends.',
          'The meter is on continuity (it beeps when two points connect). Pin 1 to pin 1, pin 2 to pin 2 and pin 3 to pin 3 each beep from one end to the other.',
          'Pins checked against each other at one end: pin 2 and pin 3 also beep.',
          'A close look at the rear of that end, the cable’s female XLR connector (the end with three holes), shows one stray strand from the pin 2 wire touching the cup of pin 3.',
        ],
        choices: [
          {
            id: 'a_pass',
            text: 'Pass it: every pin connects end to end.',
            why: 'End-to-end beeps are only half of the test. Pins 2 and 3 are joined, a short circuit across the signal pair, so little or no signal gets through. No two pins may beep to each other.',
          },
          {
            id: 'b_redo',
            text: 'Redo the pin 2 joint with every strand inside its cup, then test each pin end to end and every pair of pins again.',
            why: 'Right. The stray strand joins pins 2 and 3. After the joint is redone, the full test runs again: each pin end to end, then 1 to 2, 1 to 3 and 2 to 3, with no beep on any pair.',
          },
          {
            id: 'c_swap',
            text: 'Swap the wires on pins 2 and 3 at that end.',
            why: 'Swapping the wires leaves the stray strand in place, so the short stays, and it also reverses the signal pair at one end. The fix is the joint with the stray strand.',
          },
        ],
        correctId: 'b_redo',
      },
    ],
  },
  checks: [
    {
      id: 'e18_q1',
      prompt: 'Which kind of solder can be used without fume extraction?',
      choices: [
        {
          id: 'a_lead_free',
          text: 'Lead-free solder.',
          why: 'Lead-free solder still makes fumes. The fumes come mostly from the flux, and lead-free solder wire has flux in it too.',
        },
        {
          id: 'b_thin',
          text: 'Thin solder wire, for small joints.',
          why: 'Thin solder wire makes fumes at every joint, the same as thick wire. Small joints still need fume extraction.',
        },
        {
          id: 'c_none',
          text: 'None of them: solder with flux makes fumes, so fume extraction is set up every time.',
          why: 'Right. Every solder wire with flux in it makes fumes, with lead or without. Extraction at the joint is part of every setup.',
        },
      ],
      correctId: 'c_none',
    },
    {
      id: 'e18_q2',
      prompt: 'Another student says one iron setting works for every joint. What is true?',
      choices: [
        {
          id: 'a_depends',
          text: 'The setting, and how long the iron stays on a joint, depend on the solder, the parts and the makers’ instructions.',
          why: 'Right. Different solders, parts and boards need different settings. The makers’ instructions decide, not one number.',
        },
        {
          id: 'b_hotter',
          text: 'Hotter is always better, because the solder flows faster.',
          why: 'Too much heat can lift pads and damage parts. More heat is not always better.',
        },
        {
          id: 'c_lowest',
          text: 'The lowest setting is always best, because it cannot harm a part.',
          why: 'Too little heat leaves solder that does not flow onto the pad, like a ball sitting on the lead. Too little heat is a fault too.',
        },
      ],
      correctId: 'a_depends',
    },
    {
      id: 'e18_q3',
      prompt: 'You have picked the right answer on every card here. What have you gained?',
      choices: [
        {
          id: 'a_skill',
          text: 'The skill to make good joints with a real iron.',
          why: 'Cards on a screen teach what to look for. Making good joints takes practice with a real iron, with training and supervision.',
        },
        {
          id: 'b_knowledge',
          text: 'Knowledge of what good and faulty joints look like and how to check them. Using a real iron well takes practice with a real iron, with training and supervision.',
          why: 'Right. The cards give knowledge. Practice with real tools, guided by someone trained, is a separate step.',
        },
        {
          id: 'c_repair',
          text: 'Proof that you are ready to repair equipment.',
          why: 'Repairing equipment takes training, practice and the maker’s information for that equipment. These cards teach what to look for, nothing more.',
        },
      ],
      correctId: 'b_knowledge',
    },
  ],
  checkUnit: 'e18_check',
  takeaway:
    'A good joint has solder flowed onto both the pad and the lead. How a joint looks is a clue; the meter check, with the work unplugged from everything, confirms it. Fume extraction, eye protection and the iron stand are set up before the first joint.',
  glossary: ['XLR Connector', 'Cable Tester', 'shield', 'Short circuit', 'Open circuit'],
  details: [
    {
      title: 'Desoldering: knowing when to stop',
      body: [
        'Desoldering means removing solder, to take a part off or to redo a joint. The solder is drawn away from the joint first. A part is never pried or pulled while solder still holds its lead, because the pad can tear off with it.',
        'Stop when a pad starts to lift, when the board around the pad turns brown, or when a part will not come free. Those are signs the board is being damaged. On equipment you do not know, a repair like this is a job for a qualified technician.',
      ],
    },
    {
      title: 'Through-hole and surface-mount joints',
      body: [
        'A through-hole part has leads that pass through holes in the board and are soldered on the far side. A surface-mount part sits on pads on the board’s surface, with no holes.',
        'Surface-mount joints are small and close together, so bridges are easier to make and harder to see. A magnifier helps you look; the meter confirms.',
      ],
    },
    {
      title: 'Strain relief and insulation',
      body: [
        'A solder joint is not built to hold a cable’s weight. The connector’s cable clamp (its strain relief) grips the cable jacket, so a pull on the cable does not reach the solder.',
        'Each wire’s insulation should come close to its cup without melting back, so that bare wire cannot touch a neighboring pin.',
      ],
    },
  ],
  tour: [
    {
      id: 't_drawing',
      anchor: 'ew.18.drawing',
      says: 'The drawing shows a joint, the iron in its stand with the fume extractor, and two connectors: an XLR and a TS plug (tip and sleeve). Each card below has its own drawing. No people are drawn.',
    },
    {
      id: 't_key',
      anchor: 'ew.18.key',
      says: 'The KEY names each part of a drawing: the pad (the copper ring on the board), the lead (the part’s wire leg), the solder, the iron in its stand and the fume extractor.',
    },
    {
      id: 't_cards',
      anchor: 'ew.18.cards',
      says: 'Read a card, look at its drawing, then pick what you would do. The reason appears after you pick.',
    },
    {
      id: 't_setup',
      anchor: 'ew.18.e18_card_setup',
      says: 'The card “Before the first joint” is marked STOP-WORK DECISION. A wrong pick there would put you at risk, so every choice on that card is explained in full.',
    },
  ],
  introduces: ['drawing', 'key', 'cards', 'e18_card_setup'],
  walkthrough: [
    {
      id: 'judge_good',
      anchor: ['ew.18.e18_card_good', 'ew.18.drawing'],
      do: 'On the card “Joint on a resistor lead”, pick the answer that fits the drawing.',
      notice: 'The solder has flowed across the whole pad and up the lead in a low slope that follows the shape of the lead. The surface is dull, as lead-free solder often is.',
      why: 'Shape and flow are what a good joint shows. The look is a clue; the meter check confirms the connection.',
      target: { control: 'e18_card_good', value: 'a_good' },
      showMe: false,
    },
    {
      id: 'find_bridge',
      anchor: ['ew.18.e18_card_bridge', 'ew.18.drawing'],
      do: 'On the card “Two pads side by side”, pick the answer that fits the drawing.',
      notice: 'One blob of solder joins two pads that the schematic keeps apart: a solder bridge.',
      why: 'A bridge is an unwanted connection, a short circuit. Once the extra solder is removed, the meter confirms that the two pins are apart.',
      target: { control: 'e18_card_bridge', value: 'b_bridge' },
      showMe: false,
    },
    {
      id: 'set_up_bench',
      anchor: ['ew.18.e18_card_setup', 'ew.18.drawing'],
      do: 'On the card “Before the first joint”, pick what you would do.',
      notice: 'The iron lies loose on the bench, the fume extractor is off, the eye protection is in its case and a drink sits by the board.',
      why: 'Fumes start with the first joint, with lead-free solder too. The setup comes first: iron in its stand, extraction at the joint, eye protection, no food or drink. Wash your hands when you finish.',
      target: { control: 'e18_card_setup', value: 'c_stop' },
      showMe: false,
    },
    {
      id: 'map_xlr',
      anchor: ['ew.18.e18_card_connectors', 'ew.18.drawing'],
      do: 'On the card “Wiring an XLR and a TS plug”, pick the wiring that fits.',
      notice: 'The pin numbers are molded beside each cup. Pin 1 takes the shield; pins 2 and 3 take the signal pair.',
      why: 'From the back, the layout is mirrored compared with a front-view chart, so the numbers molded on the connector are the ones to trust.',
      target: { control: 'e18_card_connectors', value: 'b_right' },
      showMe: false,
    },
  ],
};
