/**
 * Grounding & Electrical Fundamentals — Lesson 12: safe operation and
 * escalation (spec §15). Pure data, no React.
 *
 * Checklist cards (before / during / shutdown), scenario cards (rehearsal,
 * studio, venue, outdoor), the emergency card (person may be in contact with
 * energized gear — critical) and the six-part report. No person is drawn
 * touching gear (D10): scenario panels are equipment plus a text card, and any
 * person shown stands clear. No personal data is asked for or saved.
 */
import type { LessonDef } from '../labTypes';

export const LESSON_12: LessonDef = {
  id: 'l12_safe_operation',
  num: 12,
  title: 'Safe operation and escalation',
  purpose:
    'Electrical habits matter before, during and after every job. This lesson puts them in order, and you practice what to do when something goes wrong. People always come first.',
  points: [
    'Before: read labels, inspect gear and cords, confirm the power distribution is verified and suits the setting, check site rules and who is authorized, share the power plan, and keep connectors dry and protected. Never use gear whose grounding has been modified.',
    'During: never defeat protective earth, bypass a protective device, put in a higher-rated fuse, keep resetting a breaker that trips, open AC-powered equipment, or handle damaged gear that is powered.',
    'Shutdown: mute first, then follow the maker’s order; powered speakers and amplifiers are usually last on and first off. Unplug by gripping the plug, never by pulling the cord. Do not unplug a connector while current flows through it (under load) unless that connector is rated for it. Some gear holds stored energy after it is unplugged.',
    'Emergency: if someone may be in contact with live gear, do not touch them or any exposed conductor. Keep others back, call emergency services, and have an authorized person cut the power by the proper means.',
    'A show or session never outranks electrical safety. If anyone reports a shock or a tingle, stop, get that person a medical check, and keep the gear out of service until a qualified person verifies it.',
  ],
  figure: {
    caption:
      'A job timeline in three columns (Before, During, Shutdown) with checklist items in each, plus an emergency card and a report card.',
    key: [
      'Before (pre-show)',
      'During (operation)',
      'Shutdown',
      'Checklist item',
      'Stop-work symbol',
      'Emergency card',
      'Report card — six parts',
    ],
  },
  interaction: {
    kind: 'cards',
    unit: 'l12_scenarios',
    intro:
      'Work through the job from setup to shutdown, then the scenarios. Each card asks for the response that protects people first. The practice report never asks for names or personal details.',
    cards: [
      {
        id: 'l12_card_preshow',
        title: 'Before the show: the power plan',
        details: [
          'You arrive at a venue. The house tech (the venue’s own sound technician) is busy.',
          'Your gear is labeled, and your cords look fine at a glance.',
        ],
        choices: [
          {
            id: 'a_check',
            text: 'Read labels, inspect cords and connectors, confirm verified circuits, and share the plan',
            why: 'Right. A power plan starts from real ratings, real inspection and verified circuits.',
          },
          {
            id: 'b_nearest',
            text: 'Plug into the nearest outlets, since they are all the same in a venue this size',
            why: 'Outlets are not circuits. Several outlets can share one breaker, and their capacity is unknown until verified.',
          },
          {
            id: 'c_later',
            text: 'Set up first and sort out power questions later, if something trips or runs hot',
            why: 'A trip is a protective device doing its job, not a planning tool. Plan before you plug in.',
          },
        ],
        correctId: 'a_check',
      },
      {
        id: 'l12_card_during_trip',
        title: 'During: the breaker trips again',
        critical: true,
        details: ['Halfway through rehearsal, the breaker feeding the backline (the instrument gear behind the band: guitar and bass amps, keyboards and the drum kit) trips for the third time.'],
        choices: [
          {
            id: 'a_reset',
            text: 'Reset it again; it held for an hour last time, so it should last the rehearsal',
            why: 'Safety-critical failure. Repeated trips mean an unresolved problem, such as an overload or a fault. Resetting again ignores it.',
          },
          {
            id: 'b_stop',
            text: 'Stop using that circuit and have the responsible person find the cause',
            why: 'Right. A protective device that keeps tripping needs investigation, not more resets.',
          },
          {
            id: 'c_bigger',
            text: 'Ask for a higher-rated breaker so the backline stops tripping it',
            why: 'Safety-critical failure. The breaker rating protects the wiring. A larger one can let the wiring overheat.',
          },
        ],
        correctId: 'b_stop',
      },
      {
        id: 'l12_card_during_fuse',
        title: 'During: a fuse fails',
        critical: true,
        details: [
          'A powered speaker stops working, and its fuse has blown.',
          'The only spare fuse in the case has a higher rating.',
        ],
        choices: [
          {
            id: 'a_fit',
            text: 'Put in the higher-rated fuse so it will not blow again during the show',
            why: 'Safety-critical failure. A higher-rated fuse may not blow during a fault, which raises the risk of overheating and fire.',
          },
          {
            id: 'b_out',
            text: 'Leave the higher-rated fuse out, take the speaker out of use and report it',
            why: 'Right. A blown fuse is a sign to investigate, and the rating must never go up.',
          },
          {
            id: 'c_retry',
            text: 'Switch it off and on a few times to see if it comes back by itself',
            why: 'A blown fuse does not reset, and repeated tries ignore whatever caused it.',
          },
        ],
        correctId: 'b_out',
      },
      {
        id: 'l12_card_shutdown',
        title: 'Shutdown order',
        details: ['The show is over. The system includes a mixer, outboard gear (separate effects and processing units connected to the mixer) and powered speakers.'],
        choices: [
          {
            id: 'a_order',
            text: 'Mute, then power off in the maker’s order (powered speakers and amplifiers usually first off), and grip the plug itself when you unplug',
            why: 'Right. This avoids loud pops and stress on speakers, and it uses the connectors the way they were designed to be used.',
          },
          {
            id: 'b_all',
            text: 'Switch off the main power strip first, so everything goes off at once and nothing is missed, then unplug the cables in any order',
            why: 'Switching everything off at once ignores the maker’s order: the mixer and other gear can send a loud pop while the powered speakers’ amplifiers are still running down.',
          },
          {
            id: 'c_cord',
            text: 'Pull the cords out by the cable to save time, starting at the mixer end, since the gear is already switched off and the cords cannot be damaged',
            why: 'Pulling by the cable strains and damages cords and connectors. Grip the plug itself when you unplug.',
          },
        ],
        correctId: 'a_order',
      },
      {
        id: 'l12_card_rehearsal',
        title: 'Rehearsal room: the vintage amp',
        critical: true,
        details: [
          'A band member brings a vintage amplifier. Its label marks it as a grounded (Class I) design.',
          'Its power plug has been replaced with a two-prong plug, so it has no ground pin.',
        ],
        choices: [
          {
            id: 'a_tonight',
            text: 'Use it for tonight, since it powers on fine and sounds right',
            why: 'Safety-critical failure. An amp that powers on can still be dangerous. Without its ground connection, a fault could leave its metal parts live.',
          },
          {
            id: 'b_quiet',
            text: 'Put a three-prong plug on it yourself before the show, and use it if nobody feels a tingle',
            why: 'Safety-critical failure. A new plug does not prove the ground wire inside the amplifier is connected. Repair and testing are for a qualified technician.',
          },
          {
            id: 'c_remove',
            text: 'Keep it out of use until a qualified technician restores it',
            why: 'Right. A Class I device with its protective earth missing must stay out of service until it is properly repaired or replaced.',
          },
        ],
        correctId: 'c_remove',
      },
      {
        id: 'l12_card_studio',
        title: 'Studio: a cracked power cord',
        critical: true,
        details: [
          'During a session, you notice the headphone amp’s power cord has a crack in its outer jacket, with the wires inside showing.',
          'The client wants to keep recording.',
        ],
        choices: [
          {
            id: 'a_stop',
            text: 'Stop using it, keep hands off the cord, have the person responsible switch its power off, then get it taken out of service and replaced',
            why: 'Right. A damaged power cord is a shock and fire hazard. The session waits.',
          },
          {
            id: 'b_tape',
            text: 'Wrap the crack in tape so the wires are covered, and keep going with the session, since tape makes the cord as good as new',
            why: 'Safety-critical failure. Tape is not a repair, and handling a damaged powered cord is itself a hazard.',
          },
          {
            id: 'c_finish',
            text: 'Finish the session, then report it, since it has worked all day like this and the client is paying for the studio time',
            why: 'Safety-critical failure. A session never outranks electrical safety.',
          },
        ],
        correctId: 'a_stop',
      },
      {
        id: 'l12_card_venue',
        title: 'Venue: the guest DJ',
        details: [
          'A guest DJ wants to plug a rig into a floor box (a power outlet set into the floor) that nobody has cleared you to use.',
          'The venue’s power lead (the person in charge of the venue’s electrical power) is on site.',
        ],
        choices: [
          {
            id: 'a_any',
            text: 'Let them use it; venue outlets are all rated the same',
            why: 'Outlets differ, may share breakers, and may already carry loads. Capacity must be verified.',
          },
          {
            id: 'b_chain',
            text: 'Daisy-chain a power strip from your own feed',
            why: 'Improvised distribution and daisy-chaining can overload a feed. Use only verified capacity.',
          },
          {
            id: 'c_ask',
            text: 'Ask the venue’s power lead which verified circuit the DJ may use',
            why: 'Right. The person responsible for venue power knows what each circuit can carry.',
          },
        ],
        correctId: 'c_ask',
      },
      {
        id: 'l12_card_outdoor',
        title: 'Outdoor event: rain on a power strip',
        critical: true,
        details: [
          'Light rain starts. A power strip rated for indoor use sits on the ground by the monitor mixer, and it is wet.',
        ],
        choices: [
          {
            id: 'a_dry',
            text: 'Unplug it quickly and dry it with a towel before the water gets inside it, then plug it back in under cover',
            why: 'Safety-critical failure. Touching wet, live gear can put you in the path of the electric current.',
          },
          {
            id: 'b_stop',
            text: 'Do not touch it. Stop using that feed, keep people away, and get the responsible person to cut the power by the proper means',
            why: 'Right. Moisture on live gear is a hazard. Do not touch it, stop using that feed, and tell the responsible person.',
          },
          {
            id: 'c_cover',
            text: 'Cover it with a plastic bag to keep the rain off, and carry on with the set as planned, since a little rain will not hurt a power strip',
            why: 'Safety-critical failure. It is already wet and not rated for outdoor use. Covering it does not remove the hazard.',
          },
        ],
        correctId: 'b_stop',
      },
      {
        id: 'l12_card_emergency',
        title: 'Emergency: possible contact with live gear',
        critical: true,
        details: [
          'A crew member is slumped against a metal equipment rack and is not responding.',
          'A damaged power cord is visible near the rack.',
          'You do not know whether the rack is live.',
        ],
        choices: [
          {
            id: 'a_pull',
            text: 'Pull them away from the rack by the arm as fast as you can, because every second of contact does more harm. Once they are clear, lay them down, check their breathing, call emergency services yourself and then start first aid right away',
            why: 'Safety-critical failure. If they are still in contact with live gear, touching them can send electric current through you too. Do not touch them.',
          },
          {
            id: 'b_object',
            text: 'Push them clear with a broom handle or another object, since dry wood and plastic do not carry current. Once they are free of the rack, lay them down and send someone else to call emergency services',
            why: 'Safety-critical failure. This lab does not teach moving a person or a live source with an object. On a job you cannot be sure the object is dry and does not conduct. Keep clear and get the power cut by an authorized person.',
          },
          {
            id: 'c_call',
            text: 'Do not touch them or the rack. Keep others back, call emergency services, and have an authorized person cut the power by the proper means. Give first aid only once the power is confirmed off, within your training or as the dispatcher directs',
            why: 'Right. A rescuer who touches the person can become part of the current path. Isolating the power comes first, and first aid follows once responders confirm the power is off.',
          },
        ],
        correctId: 'c_call',
      },
      {
        id: 'l12_card_report',
        title: 'The report',
        details: [
          'After an incident, you write a short report for the venue and your team.',
          'Practice only: the app never saves names or personal details.',
        ],
        choices: [
          {
            id: 'a_six',
            text: 'The symptom, the equipment, the location, the action taken, who was notified, and any restrictions still in place',
            why: 'Right. These six parts let the next person understand the problem and keep restricted gear out of use.',
          },
          {
            id: 'b_blame',
            text: 'Who caused it, how much the gear cost, who should pay for the repair, and how to stop that person from doing it again next time',
            why: 'A report is for fixing the problem and protecting people, not for blame. Roles are enough; names are not needed.',
          },
          {
            id: 'c_fixed',
            text: 'Just “fixed”, with the date and your name; the details do not matter once the system works again',
            why: 'Without details, nobody knows what happened, what was done, or what is still restricted.',
          },
        ],
        correctId: 'a_six',
      },
    ],
  },
  checks: [
    {
      id: 'l12_q1',
      prompt: 'Which rule holds before, during and after every job?',
      choices: [
        {
          id: 'a_trip',
          text: 'The show goes on unless a breaker trips or the venue stops it',
          why: 'Many hazards never trip a breaker, so a breaker that stays on is no proof of safety. If one does trip, stop and investigate.',
        },
        {
          id: 'b_quiet',
          text: 'If the system is quiet and working, the power is fine for that job and for that day',
          why: 'A quiet, working system proves nothing about the electrical installation.',
        },
        {
          id: 'c_people',
          text: 'Protect people first, because a show or session never outranks electrical safety',
          why: 'Right. People come before the show at every stage of a job: before, during and after.',
        },
      ],
      correctId: 'c_people',
    },
    {
      id: 'l12_q2',
      prompt: 'A performer reports a mild tingle from a guitar, then says they feel fine. What happens next?',
      choices: [
        {
          id: 'a_stop',
          text: 'Stop using that gear, suggest a medical check, and keep the gear out of service until a qualified person verifies it',
          why: 'Right. When someone reports a tingle, stop and get them a medical check, even if they feel fine.',
        },
        {
          id: 'b_continue',
          text: 'Carry on, since they feel fine now and a mild tingle does no lasting harm, then mention it to the house tech after the set',
          why: 'Feeling fine does not mean the hazard is gone. The gear may still be live.',
          dangerous: true,
        },
        {
          id: 'c_swap',
          text: 'Swap the guitar cable for a new one and continue the set while watching them, since a worn cable is the usual cause',
          why: 'Swapping a cable is audio troubleshooting. After a tingle report, stop using the gear.',
          dangerous: true,
        },
      ],
      correctId: 'a_stop',
    },
    {
      id: 'l12_q3',
      prompt: 'Your incident report lists the symptom, the equipment and the location. What else must it include?',
      choices: [
        {
          id: 'a_names',
          text: 'The full names and phone numbers of everyone who was present at the time',
          why: 'Personal details are not part of the report. Roles are enough.',
        },
        {
          id: 'b_rest',
          text: 'The action taken, who was notified, and any restrictions still in place',
          why: 'Right. Those three complete the six-part report.',
        },
        {
          id: 'c_blame',
          text: 'Who is to blame for it, so the venue knows who should pay for the damage',
          why: 'A report records facts and next steps, not blame.',
        },
      ],
      correctId: 'b_rest',
    },
  ],
  checkUnit: 'l12_check',
  takeaway: 'Protect people first. A show or session never outranks electrical safety.',
  // Exact live glossary names only (Comp A check 2026-11-29 + cable lab list 2026-08-15).
  glossary: ['Equipment Grounding Conductor', 'Circuit Breaker', 'Fuse', 'GFCI'],
  details: [
    {
      title: 'Stored energy',
      body: [
        'Some equipment, such as power amplifiers and lighting gear, can hold energy inside for a while after it is unplugged. That is one more reason never to open AC-powered equipment.',
      ],
    },
    {
      title: 'Listed and approved gear',
      body: [
        'Use equipment that is listed (tested and marked by a recognized testing lab) or approved for your location and the job, and follow its manual. Rules vary by country and venue.',
      ],
    },
  ],
  tour: [
    {
      id: 't_timeline',
      anchor: 'ge.12.timeline',
      says: 'The job timeline has three columns: Before, During and Shutdown. Each column lists its own checks.',
    },
    {
      id: 't_key',
      anchor: 'ge.12.key',
      says: 'The key names the three columns, a checklist item, the stop-work symbol, the emergency card and the report card.',
    },
    {
      id: 't_cards',
      anchor: ['ge.12.cards', 'ge.12.details'],
      says: 'The job cards run from setup to shutdown, and the scenario cards follow. Each card asks for the response that protects people first.',
    },
    {
      id: 't_stop_work',
      anchor: 'ge.12.stop_work',
      says: 'The stop-work symbol marks a card where a wrong answer is a safety failure. On those cards a wrong answer is shown in a STOP WORK box.',
    },
    {
      id: 't_report',
      anchor: 'ge.12.report',
      says: 'The card “The report” asks which parts a short incident report needs. The practice report never asks for names or personal details.',
    },
    {
      id: 't_checks',
      anchor: 'ge.12.checks',
      says: 'The quick checks come at the end of the page. Answer each one to finish the lesson.',
    },
  ],
  introduces: ['timeline', 'key', 'cards', 'details', 'stop_work', 'report'],
  walkthrough: [
    {
      id: 'look_columns',
      anchor: 'ge.12.timeline',
      do: 'Read the three columns of the job timeline.',
      notice: 'Before, During and Shutdown each have their own checks.',
      why: 'Electrical habits apply to the whole job, from arriving to switching off.',
    },
    {
      id: 'open_power_plan',
      anchor: ['ge.12.cards', 'ge.12.details'],
      do: 'In the JOB AND SCENARIO CARDS list, open “Before the show: the power plan”.',
      notice: 'The card says the house tech is busy, your gear is labeled, and your cords look fine at a glance. It does not say which circuits you may use.',
      why: 'A power plan starts from real ratings and verified circuits, never from free outlets.',
      target: { control: 'card', value: 'l12_card_preshow' },
      showMe: false,
    },
    {
      id: 'open_emergency',
      anchor: ['ge.12.cards', 'ge.12.stop_work'],
      do: 'In the JOB AND SCENARIO CARDS list, open “Emergency: possible contact with live gear”.',
      notice: 'The card carries the stop-work symbol, and nobody knows whether the rack is live.',
      why: 'A rescuer who touches the person can become part of the current path too. The power is cut first, by an authorized person.',
      target: { control: 'card', value: 'l12_card_emergency' },
      showMe: false,
    },
    {
      id: 'open_report',
      anchor: ['ge.12.cards', 'ge.12.report'],
      do: 'In the JOB AND SCENARIO CARDS list, open “The report”.',
      notice: 'The card is about a short report after an incident, and it says the app never saves names or personal details.',
      why: 'A clear report lets the next person understand the problem and keep restricted gear out of use.',
      target: { control: 'card', value: 'l12_card_report' },
      showMe: false,
    },
  ],
};
