/**
 * Electronics Workbench Lab, Lesson 1: "Meet the electronics workbench"
 * (spec §6 Lesson 1; plan §4 row 1; DECISIONS E5, E14). Pure data, zero React.
 *
 * Decision cards over a drawn bench. The drawing shows, with NO person and no
 * hands (E14): multimeter, oscilloscope, signal generator, current-limited
 * bench supply, fume extractor, soldering iron in its stand, magnifier, and a
 * static-control mat area. Each item carries its word label from `figure.key`.
 *
 * Cards (9): two "which instrument" cards (between them every instrument is a
 * choice, each with its purpose in the why); the bench routine in order; three
 * go / do-not decisions (a part change with the supply on, the solder bench,
 * a capacitor after power-off); three STOP cards (an exposed wall-power supply
 * section, a fuse that blows again after a repair (HOLD C7, owner 2026-12-22:
 * spec §13 item 10, a repeated unsafe action after a fault), a tube amplifier
 * chassis). The capacitor card and the three STOP cards are `critical`. No card teaches a discharge method, a wall-power step or a
 * tube step: every hazard answer ends in stop / leave it / report.
 *
 * Protective earth is recalled in exactly two sentences (points[4]) and the
 * lab that teaches it is named there.
 *
 * START: no card answered.
 * TASK DONE WHEN: every card in `interaction.cards` has its `correctId` picked
 *   (a wrong pick can be changed; unlimited retries, no timer; E5: no lock,
 *   but the unit banks only with all nine right, the four critical included).
 * KEEP: none (each step is a card choice; nothing else on the page changes it).
 */
import type { ElectronicsLessonDef } from '../labTypes';

export const LESSON_01: ElectronicsLessonDef = {
  id: 'e01_bench',
  num: 1,
  section: 'A',
  title: 'Meet the electronics workbench',
  purpose:
    'An electronics bench is set up so that mistakes are caught before power goes on and hazards are stopped before anyone is hurt. You’ll see what each instrument is for and why a bench technician follows the same routine on every job.',
  points: [
    'Every job follows one routine: inspect, predict, assemble with the supply off, inspect again, power on, measure, compare, find the fault, verify. A prediction made before power-on turns each reading into a test.',
    'A schematic shows every part and every connection with symbols. A block diagram shows only the main stages as boxes and how the signal moves between them. The physical board is the real thing: parts and copper traces (the thin copper paths on a circuit board) that make the connections the schematic shows. In Lesson 2, VIEW switches the drawing between a schematic and the board it describes.',
    'Solder smoke comes mostly from the flux (a cleaning chemical inside the solder wire that helps the solder flow), and lead-free solder has flux too. The fume extractor draws the smoke away from your face, food and drink stay off the solder bench, hands are washed after handling solder, and the hot iron goes back in its stand every time. The solder’s safety data sheet (a sheet from its maker) lists its hazards.',
    'A static spark from your body can damage chips and transistors even when it is too small to feel. This is called electrostatic discharge (ESD). Sensitive parts stay in their static-shielding bags until needed. They are handled on the static-control mat, which drains charge only when its cord connects it to ground. You also wear a wrist strap (a band around the wrist, also connected to ground) that drains the charge from your body.',
    'Bench instruments that plug into wall power keep their protective earth connected at all times. Protective earth is the connection through the plug’s ground pin that gives fault current a path, so a breaker or fuse can switch the power off. Grounding & Electrical Fundamentals teaches how protective earth works.',
    'Every circuit in this lab is a low-voltage model on a screen. Wall-power sections, tube amplifiers and stored charge in real equipment are work for a qualified technician: on this bench the answer to any of them is stop and report.',
  ],
  figure: {
    caption:
      'This is a drawing of an electronics bench. The instruments: a multimeter, an oscilloscope, a signal generator and a current-limited bench supply. The soldering area: a soldering iron resting in its stand, a fume extractor and a magnifier. In front is a static-control mat, the place where sensitive parts are handled.',
    key: [
      'MULTIMETER: measures one value at a time and shows it as a number: volts, amps or ohms',
      'OSCILLOSCOPE: shows a voltage over time as a line on its screen',
      'SIGNAL GENERATOR: makes test signals, such as a test tone, to feed into a circuit',
      'BENCH SUPPLY: powers a circuit at a set voltage, with a current LIMIT',
      '+ AND −: the bench supply’s two output posts, red + and black −, where a circuit’s power leads connect',
      'FUME EXTRACTOR: a fan and filter that draw solder smoke away from your face',
      'IRON IN STAND: the hot soldering iron rests in its stand whenever it is not in use',
      'MAGNIFIER: a lens for inspecting small parts and solder joints',
      'STATIC-CONTROL MAT: a mat, connected to ground by its cord, that drains static charge away slowly, for handling sensitive parts',
    ],
  },
  model:
    'MODEL: a drawn, typical electronics bench. Real benches differ in layout and equipment, and each workplace sets its own rules.',
  interaction: {
    kind: 'cards',
    unit: 'e01_bench_safety',
    intro:
      'Look over the bench, then answer each card. Pick an answer and its reason appears; a wrong pick can be changed. On a card marked STOP-WORK DECISION, a wrong answer could injure someone, so every choice there is explained in full. Every card must be answered right to finish the lesson.',
    cards: [
      {
        id: 'e01_card_power_source',
        title: 'Power for a new circuit',
        details: [
          'A new circuit, built on a breadboard (a plastic board with rows of holes that join parts without solder), needs a steady 5 V of direct current (DC: current that flows one way only) to run.',
          'If a wire is in the wrong place and makes a short circuit (an unwanted path that lets far too much current flow), you want the bench to hold the current down to a small amount that you set.',
          'Which instrument powers the circuit?',
        ],
        choices: [
          {
            id: 'a_generator',
            text: 'The signal generator',
            why: 'A signal generator makes test signals to feed into a circuit’s input. It is not the bench’s power source for a circuit.',
          },
          {
            id: 'b_supply',
            text: 'The bench supply',
            why: 'Right. A bench supply holds a set voltage, and its LIMIT knob sets the most current it will deliver. If a fault tries to draw more, the supply holds the current at the limit.',
          },
          {
            id: 'c_meter',
            text: 'The multimeter',
            why: 'A multimeter measures volts, amps or ohms. It does not deliver power to a circuit.',
          },
          {
            id: 'd_scope',
            text: 'The oscilloscope',
            why: 'An oscilloscope shows a voltage over time as a line on its screen. It measures; it does not deliver power.',
          },
        ],
        correctId: 'b_supply',
      },
      {
        id: 'e01_card_see_signal',
        title: 'See the shape of a signal',
        details: [
          'You feed a 1 kHz test tone (a steady test signal at 1,000 cycles per second) into an amplifier circuit on the bench.',
          'You want to see whether the peaks of the wave coming out are round or flattened. Flattened peaks are called clipping.',
          'Which instrument shows you that?',
        ],
        choices: [
          {
            id: 'a_meter',
            text: 'The multimeter',
            why: 'A multimeter shows one number at a time. It cannot show the shape of a wave, so it cannot show flattened peaks.',
          },
          {
            id: 'b_generator',
            text: 'The signal generator',
            why: 'The signal generator makes the test tone that goes into the circuit. It does not show what comes out.',
          },
          {
            id: 'c_scope',
            text: 'The oscilloscope',
            why: 'Right. An oscilloscope draws the voltage over time as a line on its screen, so flattened peaks show up as flat tops on the wave.',
          },
        ],
        correctId: 'c_scope',
      },
      {
        id: 'e01_card_routine',
        title: 'The bench routine',
        details: [
          'Every job on this bench follows the same routine, from the first look to the last check.',
          'Which order is right?',
        ],
        choices: [
          {
            id: 'a_build_live',
            text: 'Assemble with the supply on, power on, measure, then predict what the readings should have been.',
            why: 'Building with the supply on risks a short while parts go in. A prediction made after measuring cannot catch a wrong reading. Predict first, and build with the supply off.',
          },
          {
            id: 'b_swap_until',
            text: 'Inspect, assemble with the supply off, power on, measure, then swap the parts you suspect until the readings look right.',
            why: 'Swapping parts on a hunch skips the prediction and the comparison, so no reading shows what the fault was. Each change follows evidence and is verified by a new measurement.',
          },
          {
            id: 'c_routine',
            text: 'Inspect, predict, assemble with the supply off, inspect again, power on, measure, compare, find the fault, verify.',
            why: 'Right. You know what the readings should be before power goes on, so a wrong reading stands out. A fix counts only when a new measurement confirms it.',
          },
        ],
        correctId: 'c_routine',
      },
      {
        id: 'e01_card_part_swap',
        title: 'Changing a part',
        details: [
          'The circuit is powered and one reading is wrong. You think one resistor (a part that limits the current) in the circuit is the wrong value.',
          'You have the right resistor ready.',
          'What do you do to change the resistor?',
        ],
        choices: [
          {
            id: 'a_power_off',
            text: 'Turn the supply off, change the resistor, inspect the wiring again, then power on.',
            why: 'Right. Parts go in and out only with the supply off. A loose lead on a powered board can touch the wrong point and short the circuit.',
          },
          {
            id: 'b_quick_live',
            text: 'Change it quickly with the power on, so you can watch the reading change.',
            why: 'While one lead is loose on a powered board, it can touch the wrong point, short the circuit and damage parts. The supply goes off first.',
          },
          {
            id: 'c_lower_limit',
            text: 'Leave the supply on, but turn the LIMIT down first, so a slip cannot draw much current.',
            why: 'A lower limit holds down the current a mistake can draw, but the board is still powered. Parts change only with the supply off.',
          },
        ],
        correctId: 'a_power_off',
      },
      {
        id: 'e01_card_solder_bench',
        title: 'Before you solder',
        details: [
          'You are about to solder a wire to a connector. Your lunch is on the bench beside the iron.',
          'The fume extractor is switched off. The solder is lead-free.',
          'What do you do before you start soldering?',
        ],
        choices: [
          {
            id: 'a_no_fumes',
            text: 'Leave the extractor off and eat while you work: lead-free solder gives off no fumes, so there is nothing to draw away.',
            why: 'Lead-free does not mean fume-free: the flux inside the solder makes smoke when it is heated, and lead-free solder has flux too. Food on the solder bench can pick up solder residue.',
            dangerous: true,
          },
          {
            id: 'b_extract_clean',
            text: 'Move the lunch off the bench, aim the extractor at the joint and switch it on, and wash your hands afterward.',
            why: 'Right. The extractor draws the flux smoke away before it reaches your face, food stays clear of solder residue, and washing takes the residue off your hands.',
          },
          {
            id: 'c_window',
            text: 'Open the window behind the bench, leave the extractor off and move the lunch to the far end of the bench.',
            why: 'Air from a window does not reliably carry the smoke away from your face, and food anywhere on the solder bench can pick up solder residue. The extractor, aimed at the joint, draws the smoke away where it starts.',
          },
        ],
        correctId: 'b_extract_clean',
      },
      {
        id: 'e01_card_stored_charge',
        title: 'A large capacitor after power-off',
        details: [
          'A circuit board from an audio device is on the bench. The device was unplugged a minute ago.',
          'Near the board’s power input is a large capacitor (a part that stores electric charge and can release it all at once).',
          'What do you do with the board?',
        ],
        choices: [
          {
            id: 'a_power_off_empty',
            text: 'The device has been unplugged for a minute, so the capacitor is empty: handle the board as usual.',
            why: 'Unplugging stops new charge from coming in, but a capacitor can hold its charge for a long time afterward. Power off is not proof that no energy is stored.',
            dangerous: true,
          },
          {
            id: 'b_touch_test',
            text: 'Wait a few more minutes for the capacitor to empty, then touch its leads to check that nothing is left.',
            why: 'A capacitor can keep its charge far longer than a few minutes, and touching the leads is exactly how stored charge reaches a person. Checking for stored energy is a job for a qualified technician with the right equipment.',
            dangerous: true,
          },
          {
            id: 'c_treat_charged',
            text: 'Treat the capacitor as charged: hands off its leads, and the board goes to a qualified technician.',
            why: 'Right. A capacitor can keep its charge after power-off. Until a qualified technician has dealt with it, you treat it as charged.',
          },
        ],
        correctId: 'c_treat_charged',
        critical: true,
      },
      {
        id: 'e01_card_exposed_supply',
        title: 'Wall-power section showing',
        details: [
          'A powered speaker comes to the bench with a cover missing. Its power supply board, the section that takes in wall power, is exposed.',
          'The owner says the speaker does not turn on.',
          'What do you do with the speaker?',
        ],
        choices: [
          {
            id: 'a_plug_in',
            text: 'Plug it in for a moment to see whether any light on the supply board comes on.',
            why: 'A wall-power section can expose hazardous voltage the moment it is plugged in. This bench never powers or probes a wall-power circuit.',
            dangerous: true,
          },
          {
            id: 'b_stop_report',
            text: 'Stop. Leave it unplugged, keep your hands out of it, label it and report it to a qualified technician.',
            why: 'Right. An exposed wall-power section is a hazard, and safety comes before any troubleshooting. A qualified technician takes the job from here.',
          },
          {
            id: 'c_meter_unplugged',
            text: 'Leave it unplugged and check the parts on the supply board with the multimeter to find the one that failed.',
            why: 'Even unplugged, a wall-power section can hold stored charge, and testing it is work for a qualified technician.',
            dangerous: true,
          },
        ],
        correctId: 'b_stop_report',
        critical: true,
      },
      {
        id: 'e01_card_fault_returns',
        title: 'The same fault again',
        details: [
          'A unit on the bench blew its fuse (a small part that melts and breaks the circuit when too much current flows).',
          'A new fuse of the type and rating the maker specifies was fitted. It blew the moment the power came back on.',
          'What do you do next?',
        ],
        choices: [
          {
            id: 'a_try_again',
            text: 'Fit one more new fuse of the same type and rating and switch on again: the last fuse may have been weak.',
            why: 'A second blown fuse shows that the fault is still there. Every new try sends the fault current through the unit again, and it can overheat parts and start a fire.',
            dangerous: true,
          },
          {
            id: 'b_bigger_fuse',
            text: 'Fit a fuse with a higher rating, so the unit stays on long enough to find the fault.',
            why: 'Never. A bigger fuse lets more current flow before it blows, so the fault can overheat wiring and parts and start a fire.',
            dangerous: true,
          },
          {
            id: 'c_stop_report',
            text: 'Stop. Switch it off, leave it unplugged, and report both blown fuses to a qualified technician.',
            why: 'Right. The same unsafe result twice means the fault is still there, and trying again repeats the danger. The unit stays off until a qualified technician has found the cause.',
          },
        ],
        correctId: 'c_stop_report',
        critical: true,
      },
      {
        id: 'e01_card_tube_amp',
        title: 'Tube amplifier with a crackle',
        details: [
          'A guitar tube amplifier (an amplifier that uses vacuum tubes) comes in because it crackles.',
          'A friend suggests taking the chassis (the metal frame that holds the electronics) out of the cabinet to look inside.',
          'What do you do with the amplifier?',
        ],
        choices: [
          {
            id: 'a_stop_closed',
            text: 'Stop. Leave the chassis closed in its cabinet and report the crackle to a qualified technician.',
            why: 'Right. Tube amplifiers work with high internal voltages and can hold stored charge after they are unplugged. The chassis stays closed, and a qualified technician takes the job from here.',
          },
          {
            id: 'b_unplug_open',
            text: 'Unplug it and take the chassis out right away: unplugged means no voltage inside.',
            why: 'A tube amplifier can hold dangerous stored charge after it is unplugged. Unplugged does not mean no voltage inside.',
            dangerous: true,
          },
          {
            id: 'c_open_playing',
            text: 'Take the chassis out while the amplifier plays quietly, so you can find the crackle by ear.',
            why: 'Opening a powered tube amplifier exposes high voltages. Safety always comes before troubleshooting: stop and report.',
            dangerous: true,
          },
        ],
        correctId: 'a_stop_closed',
        critical: true,
      },
    ],
  },
  checks: [
    {
      id: 'e01_q1',
      prompt:
        'You need to see every part of a preamp (a small amplifier that raises a weak signal, such as a microphone’s), every connection between the parts, and each part’s value. Which drawing shows all of that?',
      choices: [
        {
          id: 'a_block',
          text: 'The block diagram',
          why: 'A block diagram shows the main stages as boxes and how the signal moves between them. It leaves out the individual parts and their values.',
        },
        {
          id: 'b_schematic',
          text: 'The schematic',
          why: 'Right. A schematic uses a symbol for every part and a line for every connection, and it prints each part’s value beside its symbol.',
        },
        {
          id: 'c_board_photo',
          text: 'A photo of the circuit board',
          why: 'A photo shows where the parts sit, but many connections run under parts or on the far side of the board, and values are often too small to read.',
        },
      ],
      correctId: 'b_schematic',
    },
    {
      id: 'e01_q2',
      prompt:
        'A chip is about to go onto a board. What protects the chip from electrostatic discharge (ESD), a static spark from your body?',
      choices: [
        {
          id: 'a_mat_bag',
          text: 'Its static-shielding bag until it is needed, then the grounded mat and a wrist strap while you handle it.',
          why: 'Right. The bag shields the chip until you need it. The mat, connected to ground by its cord, drains static charge away slowly instead of in a spark, and the wrist strap drains the charge from your body.',
        },
        {
          id: 'b_too_small',
          text: 'Nothing extra: a static spark too small to feel or see is far too weak to damage a chip or a transistor.',
          why: 'A static spark far too small to feel can still damage chips and transistors, sometimes without any sign until later.',
        },
        {
          id: 'c_pocket',
          text: 'Your shirt pocket until it is needed, then the bare bench top while you work.',
          why: 'A pocket gives no protection from static, and clothing builds up static charge. The chip stays in its static-shielding bag until needed, then goes on the grounded mat.',
        },
      ],
      correctId: 'a_mat_bag',
    },
    {
      id: 'e01_q3',
      prompt:
        'The oscilloscope plugs into wall power, and its plug has a ground pin for protective earth. What happens to that protective earth on this bench?',
      choices: [
        {
          id: 'a_lift_hum',
          text: 'The protective earth is lifted (disconnected) with an adapter whenever the scope picks up hum (a low, steady sound that comes from wall power).',
          why: 'Protective earth is never lifted, for hum or any other reason. Without it, a fault inside the instrument has no path that lets a breaker or fuse switch the power off.',
          dangerous: true,
        },
        {
          id: 'b_low_voltage',
          text: 'The protective earth can be removed while the bench works on low-voltage circuits.',
          why: 'The instrument itself runs on wall power, whatever circuit it is measuring. Its protective earth stays connected.',
          dangerous: true,
        },
        {
          id: 'c_always',
          text: 'The protective earth stays connected at all times.',
          why: 'Right. Protective earth gives fault current a path, so a breaker or fuse can switch the power off. Grounding & Electrical Fundamentals teaches how protective earth works.',
        },
      ],
      correctId: 'c_always',
    },
  ],
  checkUnit: 'e01_check',
  takeaway:
    'Predict before you power on, change parts only with the supply off, and stop and report whenever wall power, a tube amplifier or stored charge is involved.',
  glossary: ['Oscilloscope', 'Signal Generator', 'Capacitor', 'Voltage', 'Current', 'Direct current'],
  details: [
    {
      title: 'Why lead-free solder still needs the extractor',
      body: [
        'Most of the smoke from a solder joint comes from the flux, the cleaning chemical inside the solder wire. Lead-free solder has flux too, so lead-free solder smokes like any other kind.',
        'Solder also leaves residue on your fingers. Wash your hands after handling solder, and keep food and drink away from the solder bench, so the residue stays out of your mouth.',
      ],
    },
  ],
  tour: [
    {
      id: 't_drawing',
      anchor: 'ew.01.drawing',
      says: 'The drawing is a typical electronics bench: the instruments, the soldering area, and a static-control mat where sensitive parts are handled.',
    },
    {
      id: 't_key',
      anchor: 'ew.01.key',
      says: 'The key names each item: multimeter, oscilloscope, signal generator, bench supply with its + and − posts, fume extractor, iron in its stand, magnifier and static-control mat.',
    },
    {
      id: 't_cards',
      anchor: 'ew.01.cards',
      says: 'Each card is one decision at the bench. Pick an answer and its reason appears. A wrong pick can be changed.',
    },
    {
      id: 't_stop',
      anchor: ['ew.01.e01_card_exposed_supply', 'ew.01.e01_card_tube_amp'],
      says: 'Cards marked STOP-WORK DECISION are about hazards. On those cards the right answer is always to stop the work and hand it to a qualified technician, never to try a repair.',
    },
  ],
  introduces: ['drawing', 'key', 'cards'],
  walkthrough: [
    {
      id: 'pick_supply',
      anchor: ['ew.01.e01_card_power_source', 'ew.01.drawing'],
      do: 'On the card “Power for a new circuit”, pick the instrument that fits.',
      notice:
        'The bench supply powers the circuit at a set voltage. Its LIMIT holds the current down if a wiring mistake tries to draw too much.',
      why: 'The other three instruments measure a circuit or make test signals for it. Only the bench supply is built to power a circuit, with a current limit for new builds.',
      target: { control: 'e01_card_power_source', value: 'b_supply' },
      showMe: false,
    },
    {
      id: 'pick_signal',
      anchor: ['ew.01.e01_card_see_signal', 'ew.01.drawing'],
      do: 'On the card “See the shape of a signal”, pick the instrument that fits.',
      notice:
        'The oscilloscope draws the voltage over time as a line on its screen, so flattened peaks show up as flat tops on the wave.',
      why: 'A multimeter shows one number at a time, so it cannot show the shape of a wave. The signal generator makes the test tone that goes in; it does not show what comes out.',
      target: { control: 'e01_card_see_signal', value: 'c_scope' },
      showMe: false,
    },
    {
      id: 'pick_routine',
      anchor: 'ew.01.e01_card_routine',
      do: 'On the card “The bench routine”, pick the order that fits.',
      notice:
        'The routine starts with inspecting and predicting and ends with verifying. Once the build is finished, you inspect again, and only then does power go on.',
      why: 'A prediction made before power-on turns every reading into a test: a reading that disagrees with the prediction points to a fault.',
      target: { control: 'e01_card_routine', value: 'c_routine' },
      showMe: false,
    },
    {
      id: 'pick_part_swap',
      anchor: 'ew.01.e01_card_part_swap',
      do: 'On the card “Changing a part”, pick the answer that fits.',
      notice:
        'The supply goes off before the resistor comes out, and the wiring is inspected again before power returns.',
      why: 'A loose lead on a powered board can touch the wrong point and short the circuit. The bench in this lab refuses circuit changes while POWER is ON for the same reason.',
      target: { control: 'e01_card_part_swap', value: 'a_power_off' },
      showMe: false,
    },
    {
      id: 'pick_solder',
      anchor: 'ew.01.e01_card_solder_bench',
      do: 'On the card “Before you solder”, pick the answer that fits.',
      notice:
        'The lunch leaves the solder bench, the fume extractor is switched on and aimed at the joint, and hands are washed after handling solder.',
      why: 'Solder smoke comes mostly from the flux, and lead-free solder has flux too. The extractor draws the smoke away where it starts, and food kept off the bench stays clear of solder residue.',
      target: { control: 'e01_card_solder_bench', value: 'b_extract_clean' },
      showMe: false,
    },
    {
      id: 'pick_stored_charge',
      anchor: 'ew.01.e01_card_stored_charge',
      do: 'On the card “A large capacitor after power-off”, pick the answer that fits.',
      notice:
        'The capacitor is treated as charged: hands stay off its leads, and the board goes to a qualified technician.',
      why: 'A capacitor can keep its charge long after the power is off. Unplugged is not proof that a circuit holds no energy.',
      target: { control: 'e01_card_stored_charge', value: 'c_treat_charged' },
      showMe: false,
    },
    {
      id: 'pick_exposed_supply',
      anchor: 'ew.01.e01_card_exposed_supply',
      do: 'On the card “Wall-power section showing”, pick the answer that fits.',
      notice:
        'The answer is STOP: the speaker stays unplugged, nobody reaches into it, and it is labeled and reported to a qualified technician.',
      why: 'A wall-power section can expose hazardous voltage and hold stored charge. This bench never powers, opens or probes one.',
      target: { control: 'e01_card_exposed_supply', value: 'b_stop_report' },
      showMe: false,
    },
    {
      id: 'pick_fault_returns',
      anchor: 'ew.01.e01_card_fault_returns',
      do: 'On the card “The same fault again”, pick the answer that fits.',
      notice: 'The answer is STOP: the unit stays off and unplugged, and both blown fuses are reported to a qualified technician.',
      why: 'A fault that blows a second fuse is still there. Trying again, or fitting a bigger fuse, sends the fault current through the unit again.',
      target: { control: 'e01_card_fault_returns', value: 'c_stop_report' },
      showMe: false,
    },
    {
      id: 'pick_tube_amp',
      anchor: 'ew.01.e01_card_tube_amp',
      do: 'On the card “Tube amplifier with a crackle”, pick the answer that fits.',
      notice: 'The answer is STOP: the chassis stays closed, and the crackle is reported to a qualified technician.',
      why: 'Tube amplifiers use high internal voltages and can hold stored charge after they are unplugged. Safety always comes before troubleshooting.',
      target: { control: 'e01_card_tube_amp', value: 'a_stop_closed' },
      showMe: false,
    },
  ],
};
