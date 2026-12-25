/**
 * Pro Audio Safety Lab — Lesson 14: emergency preparedness and incident
 * response (spec §9). Pure data, no React.
 *
 * "Emergency venue orientation" over a FICTIONAL theater map (the Juniper Street
 * Theater, 400 Juniper Street; invented). First the learner locates each
 * resource before work (exits and the alternative route, assembly area, AED,
 * first-aid kit, alarm point, site emergency lead); then the emergency cases
 * (the page may present them in random order). 911 is labeled a US example; the
 * local emergency number is used elsewhere. Steps that can happen at the same
 * time are not forced into an order that delays calling for help. Ordinary audio
 * staff are never cast as crowd controllers, and the production PA never stands
 * in for a life-safety system. No graphic injury, diagnosis or physical
 * practice; first-aid courses teach CPR and AED use (an AED guides an untrained helper). No person drawn
 * touching a hazard (S10); no sound (S7). No real emergency call button.
 */
import type { SafetyLessonDef } from '../labTypes';

export const SAFETY_LESSON_14: SafetyLessonDef = {
  id: 's14_emergency',
  num: 14,
  title: 'Emergency preparedness and incident response',
  purpose:
    'In an emergency there is no time to look for the exit or the AED (automated external defibrillator, a portable device that tells you, step by step, how to help a person whose heart has stopped). In this lesson you practice finding every emergency resource before work starts, then responding when something goes wrong.',
  points: [
    'Before work, learn the site address, how to call for help, the exits and an alternative route, the assembly area, the emergency lead, where the first-aid kit and AED are, the alarm point, and the plan for people who need help to evacuate.',
    'Call your local emergency number (911 in the US, for example) and follow the dispatcher’s and trained responders’ instructions. Calling for help, warning others and keeping the scene clear can happen at the same time.',
    'Scene safety first: protect others from the continuing hazard without putting yourself in danger. Do not touch someone who may still be in contact with an energized source.',
    'Do not move an injured person unless staying where they are puts them in immediate danger or responders tell you to. Stay clear of smoke, and never go back in until you are authorized.',
    'Report the incident once the immediate danger is managed. First-aid courses teach CPR (chest compressions for a person whose heart has stopped) and AED use, and hands-on training is the best way to learn them. In an emergency, follow the dispatcher’s instructions: the dispatcher can guide you step by step, and an AED is built to guide an untrained helper with its own spoken instructions.',
  ],
  figure: {
    caption:
      'A floor map of the fictional Juniper Street Theater: stage, seating, lobby, mix position, backstage corridor, equipment room and loading dock. A dashed line shows the alternative route. Markers show the exits, assembly area, AED, first-aid kit, alarm point and the place where the emergency lead is based. Finding these places before work starts means no time is lost looking for them in an emergency.',
    key: [
      'Exit (E1 lobby doors, E2 house-left side exit on the audience’s left, E3 stage door to the dock)',
      'Alternative route',
      'Assembly area (far end of the parking lot)',
      'AED (lobby, beside the box office)',
      'First-aid kit (stage manager’s desk)',
      'Alarm point (fire alarm pull station by E2)',
      'Emergency lead (duty manager, radio channel 1)',
      'Stop-work symbol',
    ],
  },
  interaction: {
    kind: 'cards',
    unit: 's14_task',
    intro:
      'First, find each emergency resource on the map before work starts. Then respond to the emergencies. Everything here is fictional practice: no real call is made.',
    cards: [
      {
        id: 's14_card_exits',
        title: 'Before work: exits and an alternative route',
        details: [
          'You will mix the show from the mix position at the back of the seating.',
          'Find your nearest exit and a second way out in case the first is blocked.',
        ],
        choices: [
          {
            id: 'b_one',
            text: 'Lobby doors (E1) only; knowing one exit is enough, and this is the one the audience uses',
            why: 'If that route is blocked, you need a second one already in mind.',
          },
          {
            id: 'c_dock',
            text: 'Across the stage, through the backstage corridor and out the dock (E3), the way the gear came in',
            why: 'That route crosses the whole building and the stage. Your nearest exits are E1 and E2.',
          },
          {
            id: 'a_both',
            text: 'Lobby doors (E1) nearest, and the house-left side exit (E2) as the alternative',
            why: 'Right. Knowing two ways out matters when smoke or a crowd blocks the first.',
          },
        ],
        correctId: 'a_both',
      },
      {
        id: 's14_card_assembly',
        title: 'Before work: the assembly area',
        details: ['After an evacuation, where does the crew gather so everyone can be counted?'],
        choices: [
          {
            id: 'a_dock',
            text: 'On the loading dock, close to the gear',
            why: 'The dock is part of the building’s hazard area, and people gathered there would block responders. Use the assembly area in the plan.',
          },
          {
            id: 'b_lot',
            text: 'The assembly area at the far end of the parking lot',
            why: 'Right. Everyone meets there so the emergency lead can check that nobody is missing.',
          },
          {
            id: 'c_anywhere',
            text: 'Anywhere outside; just leave',
            why: 'Without a meeting point, nobody can tell whether someone is still inside.',
          },
        ],
        correctId: 'b_lot',
      },
      {
        id: 's14_card_aed',
        title: 'Before work: the AED and the first-aid kit',
        details: ['Find the AED and the first-aid kit on the map.'],
        choices: [
          {
            id: 'b_truck',
            text: 'Both are in the production truck, where the crew keeps its own safety gear',
            why: 'There is no production truck on this map. Before work, find where the venue keeps its AED and first-aid kit.',
          },
          {
            id: 'c_ask_later',
            text: 'You will ask someone if it ever comes up; venue staff know where both of them are kept and how to use them',
            why: 'In an emergency there is no time to ask. Find them now.',
          },
          {
            id: 'a_correct',
            text: 'The AED is in the lobby beside the box office; the first-aid kit is at the stage manager’s desk',
            why: 'Right. Knowing where they are saves minutes when someone collapses.',
          },
        ],
        correctId: 'a_correct',
      },
      {
        id: 's14_card_alarm_lead',
        title: 'Before work: the alarm point and the emergency lead',
        details: ['Find out how to raise the alarm and who leads in an emergency.'],
        choices: [
          {
            id: 'a_correct',
            text: 'The fire alarm pull station is by the house-left exit (E2); the duty manager is the emergency lead on radio channel 1',
            why: 'Right. You know how to raise the alarm and who to tell.',
          },
          {
            id: 'b_pa',
            text: 'Use the show’s PA (its sound system) to announce emergencies; as the person at the mixer, you are the emergency lead',
            why: 'The show’s sound system is not the venue’s emergency alarm and announcement system, and the venue names its own emergency lead. Support their announcements when asked.',
          },
          {
            id: 'c_unknown',
            text: 'There is no need to know either one; venue staff handle emergencies, and the crew simply follows what they say',
            why: 'Everyone on site needs to know how to raise the alarm and who to tell.',
          },
        ],
        correctId: 'a_correct',
      },
      {
        id: 's14_card_energized',
        title: 'Emergency: an unresponsive person near energized equipment',
        critical: true,
        details: [
          'A technician is lying unresponsive against an amp rack in the equipment room.',
          'A damaged power cord runs beside them. You cannot tell whether the rack is still energized.',
        ],
        choices: [
          {
            id: 'a_pull',
            text: 'Pull them away from the rack right away by their clothing, because every second of contact does more harm, then call for help',
            why: 'This choice is a safety-critical failure. If the source is still live, touching them can send electric current through you too. Do not touch them.',
            dangerous: true,
          },
          {
            id: 'b_call',
            text: 'Do not touch them or the rack. Keep others back, call emergency services, and have an authorized person cut the power by the proper means',
            why: 'Right. Scene safety first: help reaches the person once the power is confirmed off. Follow the dispatcher’s instructions.',
          },
          {
            id: 'c_report',
            text: 'Write down what you see first, so the report is accurate, then go and look for the duty manager in person to decide what to do',
            why: 'This choice is a safety-critical failure. Never delay an emergency call to write a report.',
          },
        ],
        correctId: 'b_call',
      },
      {
        id: 's14_card_collapse',
        title: 'Emergency: a person collapses in the lobby',
        critical: true,
        details: [
          'An audience member collapses in the lobby. They do not respond, and they are not breathing normally.',
          'There is no hazard nearby.',
        ],
        choices: [
          {
            id: 'a_call',
            text: 'Call emergency services, send someone for the AED from beside the box office, and start chest compressions as the dispatcher talks you through them',
            why: 'Right. Call, get the AED, and start chest compressions as the dispatcher guides you. If more than one person is there to help, these can happen at the same time.',
          },
          {
            id: 'b_wait',
            text: 'Wait a few minutes to see if they wake up, and call for help only if they do not, since most people who faint wake up on their own quickly',
            why: 'This choice is a safety-critical failure. Minutes matter. Call for help right away.',
          },
          {
            id: 'c_drive',
            text: 'Carry them to a car and drive them to a hospital yourself, which is faster than waiting for an ambulance and gets them to a doctor sooner',
            why: 'This choice is a safety-critical failure. Moving them can cause harm and delays trained help. Call emergency services.',
            dangerous: true,
          },
        ],
        correctId: 'a_call',
      },
      {
        id: 's14_card_smoke',
        title: 'Emergency: smoke in the equipment room',
        critical: true,
        details: [
          'You open the equipment room door and see smoke near the ceiling.',
          'Your laptop and drives are on the desk inside.',
        ],
        choices: [
          {
            id: 'b_alarm',
            text: 'Close the door, raise the alarm, alert others, evacuate by the planned route, and do not go back in',
            why: 'Right. Raise the alarm, evacuate, call the emergency number as the site plan directs, and stay out until the fire department says it is clear.',
          },
          {
            id: 'a_laptop',
            text: 'Grab the laptop and drives quickly, since they are right by the door, then raise the alarm',
            why: 'This choice is a safety-critical failure. Smoke can overcome you quickly. Equipment is never worth going in for.',
            dangerous: true,
          },
          {
            id: 'c_look',
            text: 'Go in to find where the smoke is coming from, so you can tell the fire department exactly what is burning',
            why: 'This choice is a safety-critical failure. Stay clear of smoke. Finding the source is for the fire department.',
            dangerous: true,
          },
        ],
        correctId: 'b_alarm',
      },
      {
        id: 's14_card_fall',
        title: 'Emergency: a fall from the stage edge',
        critical: true,
        details: [
          'A crew member has fallen from the stage edge into the orchestra pit (the lowered area in front of the stage) and is in pain.',
          'Cables and stands are around them; nothing is energized nearby.',
        ],
        choices: [
          {
            id: 'a_lift',
            text: 'Help them stand up and walk it off, since staying down on a hard floor makes an injury stiffen and moving keeps the blood flowing',
            why: 'This choice is a safety-critical failure. Moving someone after a serious fall can make injuries worse. Keep them still unless they are in immediate danger.',
            dangerous: true,
          },
          {
            id: 'c_continue',
            text: 'Carry on with the changeover (switching the stage between acts) and check on them after it is done, since the show schedule comes first',
            why: 'A person hurt in a fall can get worse fast when left without help, and someone else could fall from the open edge. A serious fall needs a call for help now, and the edge needs to be guarded so it does not happen again.',
          },
          {
            id: 'b_secure',
            text: 'Keep others clear of the edge, call emergency services, avoid moving them unless they are in immediate danger, and do what the dispatcher tells you',
            why: 'Right. Secure the scene, call for help, and let trained responders decide when and how to move the person.',
          },
        ],
        correctId: 'b_secure',
      },
      {
        id: 's14_card_crowd',
        title: 'Emergency: crowd distress',
        critical: true,
        details: [
          'During the show, people near the front are being crushed against the barrier and waving for help.',
          'You are at the mix position.',
        ],
        choices: [
          {
            id: 'a_jump',
            text: 'Leave the mix position and push into the crowd to pull people out from the front of the barrier yourself, before security arrives',
            why: 'This choice is a safety-critical failure. Crowd control is for trained venue staff. Going in can add to the crush and puts you at risk.',
            dangerous: true,
          },
          {
            id: 'c_announce',
            text: 'Make your own announcement on the PA telling the crowd to move back, without waiting for security',
            why: 'An improvised announcement can set off a panic and get more people hurt, and it can conflict with the venue’s plan. Support authorized announcements only.',
          },
          {
            id: 'b_alert',
            text: 'Alert venue security and the emergency lead at once, then pause or lower the audio as they direct and support their announcements',
            why: 'Right. Your part is to alert the right people and support the authorized response. Production audio does not replace the venue’s emergency alarm and announcement system.',
          },
        ],
        correctId: 'b_alert',
      },
    ],
  },
  checks: [
    {
      id: 's14_q1',
      prompt: 'When should you find the exits, assembly area and AED at a new venue?',
      choices: [
        {
          id: 'b_during',
          text: 'During the emergency',
          why: 'There is no time to search then.',
        },
        {
          id: 'a_before',
          text: 'Before work starts',
          why: 'Right. Know the emergency plan before you need it.',
        },
        {
          id: 'c_never',
          text: 'Only if you are the emergency lead',
          why: 'Everyone on site needs to know the basics.',
        },
      ],
      correctId: 'a_before',
    },
    {
      id: 's14_q2',
      prompt: 'Someone has collapsed near equipment that may still be energized. What comes first?',
      choices: [
        {
          id: 'a_touch',
          text: 'Kneel beside them and check their breathing, since breathing is the first thing to check in first aid',
          why: 'Getting close may bring you into contact with the energized source. Scene safety comes first.',
        },
        {
          id: 'b_scene',
          text: 'Stay clear, keep others back, call emergency services, and have an authorized person cut the power',
          why: 'Right. Scene safety and the emergency call come first.',
        },
        {
          id: 'c_report',
          text: 'Fill in an incident report while the details are fresh, then call for help',
          why: 'Reports come after the immediate danger is managed.',
        },
      ],
      correctId: 'b_scene',
    },
    {
      id: 's14_q3',
      prompt: 'You evacuated because of smoke. When can you go back in?',
      choices: [
        {
          id: 'b_auth',
          text: 'Only when the fire department or emergency lead says it is clear',
          why: 'Right. No re-entry until authorized.',
        },
        {
          id: 'a_clear',
          text: 'When the smoke seems to have cleared and the alarm has stopped sounding',
          why: 'Smoke and heat can remain where you cannot see them. Wait for authorization.',
        },
        {
          id: 'c_gear',
          text: 'Quickly, to get your gear, if you stay low and are out within a minute',
          why: 'Equipment is never worth re-entering for.',
        },
      ],
      correctId: 'b_auth',
    },
    {
      id: 's14_q4',
      prompt: 'When should you report an incident?',
      choices: [
        {
          id: 'b_after',
          text: 'After the immediate danger is managed',
          why: 'Right. Act first, then report so the cause can be fixed.',
        },
        {
          id: 'a_first',
          text: 'Before calling for help, so the facts are fresh',
          why: 'Never delay an emergency response for a report.',
        },
        {
          id: 'c_never',
          text: 'Only if someone was badly hurt',
          why: 'Every incident and near miss is worth reporting, so the same thing does not happen again.',
        },
      ],
      correctId: 'b_after',
    },
  ],
  checkUnit: 's14_check',
  takeaway: 'Know the emergency plan before you need it.',
  // Exact live glossary names only (verified later; unverified names are dropped).
  // Exact live glossary names only (Comp A check 2026-11-29 + cable lab list 2026-08-15); unverified names dropped.
  glossary: [],
  details: [
    {
      title: 'Training beyond this lesson',
      body: [
        'First-aid courses from a qualified provider teach CPR, AED use and other first-aid skills with hands-on practice. This lesson does not replace those courses. In an emergency, follow the dispatcher’s instructions: the dispatcher can guide you step by step. An AED is built to be used by a person without training, and it gives spoken instructions.',
      ],
    },
    {
      title: 'Accessible evacuation',
      body: [
        'Some people need help to evacuate. Before work, learn the site’s arrangements for them, such as assigned helpers or designated waiting areas, and who coordinates them.',
      ],
    },
  ],
  tour: [
    {
      id: 't_map',
      anchor: 'sa.14.map',
      says: 'This is the fictional Juniper Street Theater. The markers show where to find each emergency resource.',
    },
    {
      id: 't_key',
      anchor: 'sa.14.key',
      says: 'The key names the exits, the alternative route, the assembly area, the AED (automated external defibrillator), the first-aid kit, the alarm point and the emergency lead.',
    },
    {
      id: 't_locate',
      anchor: 'sa.14.locate',
      says: 'Find each emergency resource on the map before work starts.',
    },
    {
      id: 't_emergencies',
      anchor: 'sa.14.emergencies',
      says: 'The emergencies are practice only. No real call is made.',
    },
    {
      id: 't_stop_work',
      anchor: 'sa.14.stop_work',
      says: 'The stop-work symbol marks an emergency where a wrong answer is a safety failure.',
    },
    {
      id: 't_checks',
      anchor: 'sa.14.checks',
      says: 'The quick checks come at the end of the page. Answer each one to finish the lesson.',
    },
  ],
  introduces: ['map', 'key', 'locate', 'emergencies', 'stop_work', 'exits', 'aed'],
  walkthrough: [
    {
      id: 'open_exits',
      anchor: ['sa.14.locate', 'sa.14.exits'],
      do: 'Open “Before work: exits and an alternative route”.',
      notice: 'The card asks for the nearest exit and a second way out from the mix position.',
      why: 'A second way out matters when smoke or a crowd blocks the first.',
      target: { control: 'card', value: 's14_card_exits' },
      showMe: false,
    },
    {
      id: 'open_aed',
      anchor: ['sa.14.locate', 'sa.14.aed'],
      do: 'Open “Before work: the AED and the first-aid kit”.',
      notice: 'The card asks where the AED and the first-aid kit are on the map.',
      why: 'Knowing where they are saves minutes when someone collapses.',
      target: { control: 'card', value: 's14_card_aed' },
      showMe: false,
    },
    {
      id: 'open_energized',
      anchor: ['sa.14.emergencies', 'sa.14.stop_work'],
      do: 'Open “Emergency: an unresponsive person near energized equipment”.',
      notice: 'The card carries the stop-work symbol, and nobody can tell whether the rack is still energized.',
      why: 'Scene safety comes first. A helper who touches the person could be shocked as well.',
      target: { control: 'card', value: 's14_card_energized' },
      showMe: false,
    },
    {
      id: 'open_crowd',
      anchor: 'sa.14.emergencies',
      do: 'Open “Emergency: crowd distress”.',
      notice: 'People near the front are pressed against the barrier and waving for help.',
      why: 'Crowd control belongs to trained venue staff. Production sound supports their announcements. It does not replace the venue’s alarm system.',
      target: { control: 'card', value: 's14_card_crowd' },
      showMe: false,
    },
  ],
};
