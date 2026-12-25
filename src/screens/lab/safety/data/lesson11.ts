/**
 * Pro Audio Safety Lab — Lesson 11: ergonomics, repetitive motion and fatigue
 * (spec §8). Pure data, no React.
 *
 * "Studio and shift planner" as cards: the workstation schematic (chair, display,
 * keyboard, mouse, console reach, foot support) and the shift timeline (breaks,
 * role rotation, transport plan). Qualitative cues only: no body measurements,
 * disability status, exact posture, required break interval or fatigue
 * threshold, and no medical claims or diagnosis. Accessible alternatives and
 * individual adjustments are accepted. Nothing personal is asked for or saved.
 * No person is drawn touching a hazard (S10); no sound (S7).
 */
import type { SafetyLessonDef } from '../labTypes';

export const SAFETY_LESSON_11: SafetyLessonDef = {
  id: 's11_ergonomics',
  num: 11,
  title: 'Ergonomics, repetitive motion and fatigue',
  purpose:
    'Long sessions, awkward setups and long shifts wear people down, and tired people make more mistakes. This lesson is about setting up the work to fit the person and treating fatigue as a hazard.',
  points: [
    'Set up the workstation to fit the person: adjustable seating, supported feet, wrists and neck in a comfortable, neutral position (straight, not bent or twisted), and the display and frequently used controls within easy reach. There is no single correct posture for everyone.',
    'Change posture and task often, take rest and listening breaks, and rest your eyes from the screen. Standing for a long time and repetitive handling need variety and breaks too.',
    'Long shifts, lack of sleep, heat, not drinking enough water, and impairment (being less alert, for example from alcohol, drugs or some medicines) slow reactions and weaken judgment, especially for driving and heavy handling.',
    'If you feel pain or fatigue, or feel unable to work safely, report it early. Early reporting lets the work be changed before a small problem becomes an injury.',
    'This is general guidance, not medical advice. Rules about breaks and working hours vary by place and job. If symptoms do not go away, see a health professional.',
  ],
  figure: {
    caption:
      'Left: an adjustable workstation drawn from the side, with the chair, display, keyboard, mouse, console reach area and foot support labeled. Right: a shift timeline from load-in to the drive home, with places for breaks, role swaps and the transport plan. A setup that fits the person, and a shift with planned breaks, mean less strain and fewer tired mistakes.',
    key: [
      'Chair (adjustable)',
      'Display height and distance',
      'Keyboard and mouse',
      'Console reach area',
      'Foot support',
      'Shift timeline',
      'Break or role swap',
      'Transport plan',
    ],
  },
  interaction: {
    kind: 'cards',
    unit: 's11_task',
    intro:
      'Work through the studio setup, then the shift. Each card asks for the change that reduces strain or fatigue. Several answers can help; pick the one that fixes the cause. Nothing about your own body or health is asked for.',
    cards: [
      {
        id: 's11_card_display',
        title: 'Studio: the low display',
        details: [
          'An editor works with a display that sits too low, well below eye level, and leans forward to read it.',
          'By mid-afternoon their neck feels stiff.',
        ],
        choices: [
          {
            id: 'b_push',
            text: 'Push through the stiffness until the session ends, then rest the neck overnight',
            why: 'Working through discomfort lets strain build up. Change the setup instead.',
          },
          {
            id: 'a_raise',
            text: 'Raise the display and bring it to a comfortable distance so their head can stay upright',
            why: 'Right. Fixing the setup removes the cause of the sustained awkward posture (holding the neck bent for hours).',
          },
          {
            id: 'c_font',
            text: 'Make the text smaller so more fits on the screen and there is less scrolling',
            why: 'Smaller text makes people lean in further. That adds to the strain.',
          },
        ],
        correctId: 'a_raise',
      },
      {
        id: 's11_card_reach',
        title: 'Studio: the long reach',
        details: [
          'A mix engineer reaches across the desk all session to a controller they use constantly.',
          'Their shoulder aches by the end of the day.',
        ],
        choices: [
          {
            id: 'a_move',
            text: 'Move the controls they use most within easy reach, and the others further away',
            why: 'Right. Frequently used controls belong close; this removes the repeated long reach.',
          },
          {
            id: 'b_stretch',
            text: 'Keep the layout as it is and stretch the shoulder more during the lunch break each day',
            why: 'Stretching does not remove hundreds of long reaches. Change the layout first.',
          },
          {
            id: 'c_faster',
            text: 'Work faster so the session ends sooner and the shoulder gets a longer rest',
            why: 'Rushing adds strain and mistakes. The cause is the layout.',
          },
        ],
        correctId: 'a_move',
      },
      {
        id: 's11_card_wrist',
        title: 'Studio: wrist and neck strain reported',
        details: [
          'An editor tells you their wrist and neck have been sore for a week.',
          'They work long editing days with few breaks.',
        ],
        choices: [
          {
            id: 'a_adjust',
            text: 'Adjust the setup, vary posture and tasks with regular breaks, and encourage them to report it and see a health professional if it continues',
            why: 'Right. Fix the setup and the work pattern, and treat persistent symptoms as something to report and get checked.',
          },
          {
            id: 'b_brace',
            text: 'Tell them which wrist brace to buy and how many hours a day they should wear it, so they can keep working the same way without a break',
            why: 'That is medical advice, and it leaves the setup unchanged. Change the work, and leave treatment to a health professional.',
          },
          {
            id: 'c_ignore',
            text: 'Tell them everyone gets sore in this job and that it goes away once the project is done, so there is nothing to report or change',
            why: 'Early reports are a chance to prevent injury. Dismissing them lets it get worse.',
          },
        ],
        correctId: 'a_adjust',
      },
      {
        id: 's11_card_adjust',
        title: 'Studio: one setup does not fit all',
        details: [
          'A new engineer uses a wheelchair. The studio desk was set up for the previous engineer, who stood to work.',
        ],
        choices: [
          {
            id: 'b_same',
            text: 'Keep the setup the same so everyone uses one standard posture at the desk',
            why: 'There is no single correct posture for everyone. A setup that fits one person can strain another.',
          },
          {
            id: 'c_decide',
            text: 'Decide for them what their posture should be, based on the last engineer’s setup and habits',
            why: 'The person doing the work knows what fits. Ask and adjust together.',
          },
          {
            id: 'a_fit',
            text: 'Ask what works for them and adjust the desk height, display and control reach to suit',
            why: 'Right. Ergonomics fits the work to the person. Individual adjustments and accessible alternatives are part of good setup.',
          },
        ],
        correctId: 'a_fit',
      },
      {
        id: 's11_card_shift',
        title: 'Shift: a sixteen-hour day',
        details: [
          'The schedule runs from an early load-in through rehearsal, the show and load-out, with no planned breaks.',
          'The same two people are scheduled to do all the heavy handling.',
        ],
        choices: [
          {
            id: 'b_coffee',
            text: 'Plan on plenty of coffee and push through, since it is only one long day',
            why: 'Caffeine can mask tiredness but does not remove fatigue. The schedule itself needs to change.',
          },
          {
            id: 'c_skip',
            text: 'Skip meals to save time, so the load-out finishes and everyone rests sooner',
            why: 'Skipping food and water adds to fatigue and weakens judgment later in the shift.',
          },
          {
            id: 'a_plan',
            text: 'Ask the crew lead to plan breaks and rotate the heavy handling between more people',
            why: 'Right. Breaks and role rotation spread the load and keep people alert for the hardest part of the day.',
          },
        ],
        correctId: 'a_plan',
      },
      {
        id: 's11_card_pressure',
        title: 'Shift: “just one more hour”',
        details: [
          'It is late in load-out. You are exhausted and nearly dropped a case a moment ago.',
          'The production manager asks everyone to push on for another hour without a break.',
        ],
        choices: [
          {
            id: 'b_quiet',
            text: 'Say nothing and keep lifting so you do not look weak in front of the crew',
            why: 'Fatigue is a hazard, not a test of toughness. A near drop is a warning sign.',
          },
          {
            id: 'a_speak',
            text: 'Tell the crew lead you are too tired to handle heavy gear safely, and ask for a break',
            why: 'Right. Speaking up early is professional. People get hurt when they are pushed to keep going while exhausted.',
          },
          {
            id: 'c_rush',
            text: 'Speed up so the hour goes faster and the heavy cases are done first',
            why: 'Rushing while exhausted raises the chance of a dropped load or a fall.',
          },
        ],
        correctId: 'a_speak',
      },
      {
        id: 's11_card_driver',
        title: 'Shift: the drive home',
        critical: true,
        details: [
          'After a long load-out, the van driver has been awake for twenty hours and keeps yawning.',
          'Home is a three-hour drive away, and the team wants to leave now.',
        ],
        choices: [
          {
            id: 'b_rested',
            text: 'Switch to a rested, authorized driver, or arrange rest or other transport before anyone drives',
            why: 'Right. A rested, authorized driver, proper rest first, or other transport means nobody drives exhausted.',
          },
          {
            id: 'a_caffeine',
            text: 'Give the driver an energy drink and leave now, stopping for another on the way',
            why: 'This choice is a safety-critical failure. Caffeine does not remove fatigue. Driving while exhausted risks the driver, the crew and everyone on the road.',
            dangerous: true,
          },
          {
            id: 'c_window',
            text: 'Open the windows and turn the music up so the driver stays awake for the whole drive',
            why: 'This choice is a safety-critical failure. Tricks like these do not restore alertness.',
            dangerous: true,
          },
        ],
        correctId: 'b_rested',
      },
    ],
  },
  checks: [
    {
      id: 's11_q1',
      prompt: 'Which of these is a sustained awkward posture?',
      choices: [
        {
          id: 'b_adjusting',
          text: 'Changing position and standing up now and then',
          why: 'Changing posture is good practice, not a problem.',
        },
        {
          id: 'a_leaning',
          text: 'Leaning forward all day to read a display that sits too low',
          why: 'Right. Holding the neck bent for hours is a sustained awkward posture.',
        },
        {
          id: 'c_close',
          text: 'Keeping often-used controls within easy reach',
          why: 'That reduces strain; it is the goal.',
        },
      ],
      correctId: 'a_leaning',
    },
    {
      id: 's11_q2',
      prompt: 'A colleague’s wrist hurts after long editing days. What helps most?',
      choices: [
        {
          id: 'b_ignore',
          text: 'Wait and see if it goes away by itself over the next few weeks',
          why: 'Waiting leaves the cause in place. Early changes prevent bigger problems.',
        },
        {
          id: 'c_more',
          text: 'Work longer days to finish the project sooner, then rest the wrist',
          why: 'More hours of the same strain makes it worse.',
        },
        {
          id: 'a_change',
          text: 'Change the setup and vary tasks and posture, and report it if it continues',
          why: 'Right. Fix the cause, change the work pattern, and report persistent symptoms.',
        },
      ],
      correctId: 'a_change',
    },
    {
      id: 's11_q3',
      prompt: 'After a twenty-hour day, which plan for the drive and the last heavy lifts is right?',
      choices: [
        {
          id: 'a_caffeine',
          text: 'Coffee for everyone, then carry on with the same driver and the same lifters',
          why: 'Caffeine does not remove fatigue.',
        },
        {
          id: 'c_fast',
          text: 'Finish as fast as possible to get it over with, then drive with the windows open',
          why: 'Speed plus fatigue raises the chance of a crash, a drop or a fall.',
        },
        {
          id: 'b_rest',
          text: 'Rest first or use a rested, authorized driver, and get fresh people or more help for the lifts',
          why: 'Right. Fatigue is a hazard for driving and handling. Change who does it, or when.',
        },
      ],
      correctId: 'b_rest',
    },
  ],
  checkUnit: 's11_check',
  takeaway: 'Fatigue is a safety hazard. Working while exhausted does not make anyone more professional.',
  // Exact live glossary names only (verified later; unverified names are dropped).
  // Exact live glossary names only (Comp A check 2026-11-29 + cable lab list 2026-08-15); unverified names dropped.
  glossary: [],
  details: [
    {
      title: 'Why no exact posture or break rule',
      body: [
        'Bodies, tasks and rooms differ, so there is no one posture, break interval or fatigue limit for everyone. Some places and jobs have legal rules about rest and working hours; follow them where they apply.',
        'If pain, numbness or tiredness keeps coming back, talk to a health professional. This lesson does not diagnose or treat anything.',
      ],
    },
  ],
  tour: [
    {
      id: 't_workstation',
      anchor: 'sa.11.workstation',
      says: 'The workstation is drawn from the side, with the chair, the display, the keyboard, the mouse and the foot support labeled.',
    },
    {
      id: 't_key',
      anchor: 'sa.11.key',
      says: 'The key names each part of the workstation, the shift timeline, breaks and role swaps, and the transport plan.',
    },
    {
      id: 't_reach',
      anchor: 'sa.11.reach',
      says: 'The reach area shows where often-used controls belong: close enough to use without stretching.',
    },
    {
      id: 't_timeline',
      anchor: 'sa.11.timeline',
      says: 'The shift timeline runs from load-in to the drive home, with places for breaks, role swaps and the transport plan. They fill in as you answer the shift cards correctly.',
    },
    {
      id: 't_checks',
      anchor: 'sa.11.checks',
      says: 'The quick checks come at the end of the page. Answer each one to finish the lesson.',
    },
  ],
  introduces: ['workstation', 'key', 'reach', 'timeline', 'transport'],
  walkthrough: [
    {
      id: 'open_display',
      anchor: 'sa.11.workstation',
      do: 'Open “Studio: the low display”.',
      notice: 'On this card, the editor leans forward to read a display that sits too low.',
      why: 'Raising the display removes the cause of the strain.',
      target: { control: 'card', value: 's11_card_display' },
      showMe: false,
    },
    {
      id: 'open_reach',
      anchor: ['sa.11.workstation', 'sa.11.reach'],
      do: 'Open “Studio: the long reach”.',
      notice: 'On this card, the controller the engineer uses most sits outside the reach area.',
      why: 'The controls used most belong within easy reach.',
      target: { control: 'card', value: 's11_card_reach' },
      showMe: false,
    },
    {
      id: 'open_shift',
      anchor: 'sa.11.timeline',
      do: 'Open “Shift: a sixteen-hour day”.',
      notice: 'On this card, the schedule has no planned breaks, and the same two people do all the heavy handling.',
      why: 'Breaks and rotation keep people alert for the hardest part of the day.',
      target: { control: 'card', value: 's11_card_shift' },
      showMe: false,
    },
    {
      id: 'open_driver',
      anchor: ['sa.11.timeline', 'sa.11.transport'],
      do: 'Open “Shift: the drive home”.',
      notice: 'On this card, the driver has been awake for twenty hours, and home is a three-hour drive away.',
      why: 'The job is not over until everyone is home. An exhausted driver is a serious hazard.',
      target: { control: 'card', value: 's11_card_driver' },
      showMe: false,
    },
  ],
};
