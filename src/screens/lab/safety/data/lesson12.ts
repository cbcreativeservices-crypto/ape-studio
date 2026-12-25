/**
 * Pro Audio Safety Lab — Lesson 12: outdoor production and environmental
 * hazards (spec §8). Pure data, no React.
 *
 * "Weather watch": a branching event timeline, given as cards IN ORDER (array
 * order = timeline order; the page advances the simulated clock with buttons, no
 * timed response). Lightning: stop work and move people to substantial shelter
 * per the site plan (an enclosed building or a hard-topped vehicle, never tents,
 * open-sided shelters or the stage); wait at least 30 minutes after the last
 * thunder; thunder again resets the wait; never wait for thunder if the plan
 * already calls for earlier action. Suspected heat stroke: call emergency
 * services, start rapid cooling while waiting, follow the dispatcher, no drinks
 * for someone who is not fully alert. No universal wind number: the fictional
 * event plan's action threshold is used. No live weather, location or alerts.
 * No person is drawn touching a hazard (S10); no sound (S7).
 */
import type { SafetyLessonDef } from '../labTypes';

export const SAFETY_LESSON_12: SafetyLessonDef = {
  id: 's12_outdoor',
  num: 12,
  title: 'Outdoor production and environmental hazards',
  purpose:
    'Outdoors, the weather can turn a normal show into an emergency. This lesson follows one fictional festival day and practices the decisions that keep people out of harm’s way.',
  points: [
    'Check the event’s weather plan early: who makes the call, what the action thresholds are (the wind speeds and weather events at which the plan says to stop or act), where the shelter is, and where the evacuation routes go. Weather monitoring and the plan are set before the gates open.',
    'Lightning: stop work and move people to substantial shelter as the site plan directs. That means an enclosed building or a hard-topped vehicle with the windows up, not a tent, an open-sided shelter or the stage. Stay sheltered for the wait the event plan sets, commonly at least 30 minutes after the last thunder, and restart the wait if it thunders again.',
    'Wind limits come from the event’s approved plan and the equipment’s limits; there is no one wind number for every stage or stand. Never send people up or out to dismantle gear in dangerous weather.',
    'Rain near power: do not touch wet, energized gear. Hold work on the circuit that feeds that gear, and have an authorized person isolate it (cut off its power) by the proper means.',
    'Heat: plan shade, rest, water and task rotation. Confusion or slurred speech in the heat can mean heat stroke, a medical emergency: call emergency services and start cooling while help comes.',
    'The show does not restart on a hunch. Work resumes only when the decision-maker confirms that every condition in the plan is met.',
  ],
  figure: {
    caption:
      'A festival site plan with the stage, mix tent, power distribution, crew canopy, a substantial shelter building and the vehicle lot, above a timeline from setup to late afternoon. A weather panel shows the fictional forecast, wind against the plan’s action threshold, and the thunder clock. When the wind reaches the plan’s action threshold, work stops or changes as the plan says, and while the thunder clock is running, people stay in substantial shelter.',
    key: [
      'Timeline step',
      'Weather panel (fictional)',
      'Wind action threshold (from the event plan)',
      'Thunder clock (30-minute wait)',
      'Substantial shelter',
      'Not a shelter (tent, open-sided, stage)',
      'Stop-work symbol',
    ],
  },
  interaction: {
    kind: 'cards',
    unit: 's12_task',
    intro:
      'One fictional festival day, in order. Tap LATER to move to the next step of the day; nothing here is timed. At each step, choose the decision that protects people. The event plan, not the show schedule, sets the limits.',
    cards: [
      {
        id: 's12_card_forecast',
        title: '8:00 a.m. Setup: storms in the forecast',
        details: [
          'The fictional forecast warns of afternoon thunderstorms and strong gusts.',
          'Setup has just begun. You have not seen the event’s weather plan yet.',
        ],
        choices: [
          {
            id: 'a_plan',
            text: 'Find the weather plan now: who makes the call, the action thresholds, and the shelter and evacuation routes, and share it with your crew',
            why: 'Right. Plans work when everyone knows them before they are needed.',
          },
          {
            id: 'b_later',
            text: 'Wait and see; forecasts are often wrong, and setup has only just begun, so there is time to find the plan once the storm is in sight',
            why: 'Waiting leaves no time to plan. Check the plan early, even if the weather holds.',
          },
          {
            id: 'c_self',
            text: 'Decide for yourself when to stop, based on how the sky looks, since you can see the weather better than whoever wrote the plan',
            why: 'The event has a designated decision-maker and a plan. Follow them, and report what you see.',
          },
        ],
        correctId: 'a_plan',
      },
      {
        id: 's12_card_heat',
        title: '12:30 p.m. Heat and a heavy workload',
        details: [
          'It is hot and humid. The crew has been lifting cases in full sun for hours.',
          'Water is in a truck at the far end of the site.',
        ],
        choices: [
          {
            id: 'b_finish',
            text: 'Keep going without breaks to finish the lifting before the hottest hour of the day arrives, then rest once it is done',
            why: 'Working hard in heat without rest is how heat illness starts.',
          },
          {
            id: 'c_ppe',
            text: 'Hand out hats and sunscreen and carry on as before, with water still at the truck',
            why: 'Hats help, but they are the last layer. The workload, shade, rest and water still need planning.',
          },
          {
            id: 'a_controls',
            text: 'Ask the crew lead for shade, scheduled rest, water close by and rotated heavy tasks, and keep an eye on each other',
            why: 'Right. Shade, rest, water and rotation reduce heat stress for everyone.',
          },
        ],
        correctId: 'a_controls',
      },
      {
        id: 's12_card_heatstroke',
        title: '1:45 p.m. A crew member is confused',
        critical: true,
        details: [
          'A crew member who has been working in the sun is confused, unsteady and slurring their words.',
          'They have been lifting cases in full sun since late morning.',
        ],
        choices: [
          {
            id: 'a_rest',
            text: 'Have them sit in the shade with a sports drink, and check back on them in a while, since heat illness always passes with rest',
            why: 'This choice is a safety-critical failure. Confusion in the heat can mean heat stroke, a medical emergency. Do not give drinks to someone who is not fully alert, and do not leave them.',
            dangerous: true,
          },
          {
            id: 'b_call',
            text: 'Call emergency services, start rapid cooling while you wait, stay with them, and follow the dispatcher’s instructions',
            why: 'Right. Suspected heat stroke needs emergency help and cooling right away. The dispatcher guides what to do until help arrives.',
          },
          {
            id: 'c_drive',
            text: 'Tell them to drive home and rest, since they are in no state to keep working',
            why: 'This choice is a safety-critical failure. Someone confused cannot drive, and suspected heat stroke needs emergency care now.',
            dangerous: true,
          },
        ],
        correctId: 'b_call',
      },
      {
        id: 's12_card_wind',
        title: '3:00 p.m. Gusts pass the plan’s action threshold',
        critical: true,
        details: [
          'The wind panel shows gusts above the action threshold written in this event’s plan for the stage roof and speaker towers.',
          'A band is due on stage in twenty minutes.',
        ],
        choices: [
          {
            id: 'b_tie',
            text: 'Climb the tower and tie down the speakers before the band starts its set, so the show can go on as planned, since straps hold a speaker in any wind',
            why: 'This choice is a safety-critical failure. Never send people up or out to secure or dismantle gear in dangerous wind.',
            dangerous: true,
          },
          {
            id: 'c_one_set',
            text: 'Let this one set play, since the band is ready and the crowd is waiting, and decide afterward whether the wind is strong enough to stop',
            why: 'This choice is a safety-critical failure. The threshold has been passed. The structure’s limits come before the schedule.',
          },
          {
            id: 'a_plan',
            text: 'Follow the plan: tell the decision-maker, stop work, clear people from the areas the plan names, and wait for authorization to return',
            why: 'Right. The plan’s threshold is the trigger. The show waits for the decision-maker’s all-clear.',
          },
        ],
        correctId: 'a_plan',
      },
      {
        id: 's12_card_thunder',
        title: '3:40 p.m. Thunder',
        critical: true,
        details: [
          'Thunder rumbles in the distance. No rain is falling yet.',
          'People are gathered near the stage and the mix tent.',
        ],
        choices: [
          {
            id: 'a_tent',
            text: 'Move everyone under the mix tent until it passes, since no rain is falling yet and the tent has a roof',
            why: 'This choice is a safety-critical failure. Tents, open-sided shelters and the stage are not lightning shelters.',
            dangerous: true,
          },
          {
            id: 'b_shelter',
            text: 'Stop work and direct people to substantial shelter as the plan says: the enclosed building or hard-topped vehicles',
            why: 'Right. If you can hear thunder, lightning is close enough to strike. Go to substantial shelter now.',
          },
          {
            id: 'c_wait',
            text: 'Keep working until you see lightning nearby; distant thunder is only a warning, and there is time to finish',
            why: 'This choice is a safety-critical failure. Thunder is the warning. Waiting to see lightning loses the time you need to reach shelter.',
          },
        ],
        correctId: 'b_shelter',
      },
      {
        id: 's12_card_rain_power',
        title: '3:50 p.m. Rain near the power distribution',
        critical: true,
        details: [
          'Heavy rain is pooling around a distribution box by the stage.',
          'Some of its connectors are not covered.',
          'Thunder is still rumbling.',
        ],
        choices: [
          {
            id: 'b_hold',
            text: 'Hold: keep people away, tell the decision-maker, and have an authorized person isolate the power by the proper means when that can be done safely',
            why: 'Right. When power gear is wet, hold work and keep people away. Isolation is for authorized people, and only when conditions allow.',
          },
          {
            id: 'a_move',
            text: 'Run out and lift the box onto a pallet, so the water cannot reach its connectors, holding it by its rubber handles so you stay safe',
            why: 'This choice is a safety-critical failure. Touching wet, energized gear can put you in the path of the electric current, and wet rubber handles do not protect you. You would also be out in a storm.',
            dangerous: true,
          },
          {
            id: 'c_ignore',
            text: 'Leave it on; the show will restart soon, and outdoor power gear is built for rain, so a puddle around it does no harm to anyone nearby',
            why: 'Water on energized gear can shock anyone who touches it or stands in the water around it, now and when work restarts. Hold work there and have the gear checked.',
          },
        ],
        correctId: 'b_hold',
      },
      {
        id: 's12_card_thunder_again',
        title: '4:10 p.m. Thunder again',
        critical: true,
        details: [
          'Everyone is sheltered. It has been twenty minutes since the last thunder.',
          'Then there is another rumble.',
        ],
        choices: [
          {
            id: 'a_ten',
            text: 'Ten more minutes, to finish the 30-minute wait, then go back out',
            why: 'The new thunder resets the wait: this plan’s 30 minutes start again from the latest thunder. Going back out early puts people in the open while lightning can still strike them.',
          },
          {
            id: 'b_reset',
            text: 'Restart the 30-minute wait from this thunder, and stay sheltered',
            why: 'Right. Each new thunder restarts the clock. The event plan may require a longer wait.',
          },
          {
            id: 'c_now',
            text: 'Go back now; it sounds far away, and twenty minutes have passed',
            why: 'Thunder you can hear, even far away, means lightning can still strike people in the open. Stay sheltered and restart the wait.',
          },
        ],
        correctId: 'b_reset',
      },
      {
        id: 's12_card_clearing',
        title: '4:45 p.m. The sky clears',
        critical: true,
        details: [
          'The sun is out. The last thunder was 35 minutes ago.',
          'The promoter wants the next band on stage in five minutes. The decision-maker has not given the all-clear, and nobody has checked the wet power gear or the stage since the storm.',
        ],
        choices: [
          {
            id: 'a_restart',
            text: 'Restart now; the sky is clear and 30 minutes have passed since the last thunder, so the crew can make the call themselves',
            why: 'This choice is a safety-critical failure. Clear skies and time alone are not enough. The all-clear and the checks on power and structures are still missing.',
          },
          {
            id: 'c_sound',
            text: 'Start a quick line check (testing each input) while the power and stage are being checked',
            why: 'Powering up wet gear before it is checked can give someone an electric shock. Nothing restarts until every condition in the plan is met.',
          },
          {
            id: 'b_verify',
            text: 'Wait for the decision-maker’s all-clear and for the power and structures to be checked by the responsible people',
            why: 'Right. Work resumes only when every condition in the plan is confirmed and the decision-maker gives the all-clear.',
          },
        ],
        correctId: 'b_verify',
      },
    ],
  },
  checks: [
    {
      id: 's12_q1',
      prompt: 'A crew member in the heat is confused and slurring their words. What do you do?',
      choices: [
        {
          id: 'a_water',
          text: 'Give them a cold drink and let them rest alone in the shade for a while',
          why: 'Someone who is not fully alert should not be given drinks or left alone. This may be a medical emergency.',
        },
        {
          id: 'b_call',
          text: 'Call emergency services, start rapid cooling and follow the dispatcher’s instructions',
          why: 'Right. Suspected heat stroke is an emergency. Cooling starts while help is on the way.',
        },
        {
          id: 'c_later',
          text: 'Let them finish the task they are on, then check on them at the next break',
          why: 'Confusion in the heat cannot wait. Call for help now.',
        },
      ],
      correctId: 'b_call',
    },
    {
      id: 's12_q2',
      prompt: 'Which place is a lightning shelter?',
      choices: [
        {
          id: 'c_building',
          text: 'An enclosed building or a hard-topped vehicle named in the site plan',
          why: 'Right. Only substantial shelter like this counts as a lightning shelter.',
        },
        {
          id: 'a_tent',
          text: 'The mix tent, since it has a roof and side walls that keep the rain off',
          why: 'Tents do not protect against lightning.',
        },
        {
          id: 'b_stage',
          text: 'Under the stage roof, away from the open field',
          why: 'A stage is open and is not a lightning shelter.',
        },
      ],
      correctId: 'c_building',
    },
    {
      id: 's12_q3',
      prompt: 'Everyone is sheltered and it has been 25 minutes since the last thunder. It thunders again. When can work restart?',
      choices: [
        {
          id: 'a_five',
          text: 'In five minutes, because 25 minutes of the 30-minute wait have already passed, and one more rumble does not change that',
          why: 'The new thunder resets the count.',
        },
        {
          id: 'c_sun',
          text: 'As soon as the sun comes out and the rain has stopped over the stage and the mix position, since the storm has clearly moved away',
          why: 'Lightning can strike from storms that look like they have passed.',
        },
        {
          id: 'b_thirty',
          text: 'After the wait the event plan sets, commonly at least 30 minutes from this latest thunder, and only with the decision-maker’s all-clear',
          why: 'Right. Each thunder restarts the wait, and the plan may require longer.',
        },
      ],
      correctId: 'b_thirty',
    },
    {
      id: 's12_q4',
      prompt: 'The event plan says to suspend the show when lightning is detected nearby, and that has just been reported, but nobody has heard thunder. What happens?',
      choices: [
        {
          id: 'b_follow',
          text: 'Follow the plan now, suspend, and move people to substantial shelter',
          why: 'Right. The event plan can require you to act before anyone hears thunder.',
        },
        {
          id: 'a_wait',
          text: 'Wait until thunder is heard, because the count starts from thunder',
          why: 'The plan already requires action. Do not wait for thunder when the plan calls for earlier suspension.',
        },
        {
          id: 'c_vote',
          text: 'Ask the crew to vote on it, since no one has seen or heard the storm',
          why: 'The plan and its designated decision-maker decide, not a vote.',
        },
      ],
      correctId: 'b_follow',
    },
  ],
  checkUnit: 's12_check',
  takeaway: 'Weather safety, structural limits and people’s health always matter more than the show.',
  // Exact live glossary names only (verified later; unverified names are dropped).
  // Exact live glossary names only (Comp A check 2026-11-29 + cable lab list 2026-08-15); unverified names dropped.
  glossary: [],
  details: [
    {
      title: 'Fog, haze and smoke effects',
      body: [
        'Fog and haze can reduce visibility and irritate people’s airways. Only approved effects are used, and the responsible people coordinate them with the venue and its fire alarm system. Never cover or bypass a fire alarm detector.',
      ],
    },
    {
      title: 'Where the lightning guidance comes from',
      body: [
        'The 30-minute wait and the list of substantial shelters follow lightning guidance from the US National Weather Service. An event’s own plan may require earlier or longer action, and its plan always applies.',
      ],
    },
    {
      title: 'Cold, sun and ground',
      body: [
        'Cold, strong sun, soft or uneven ground and poor visibility are hazards too. Plan for them the same way: check the plan, reduce exposure, and report changes.',
      ],
    },
  ],
  tour: [
    {
      id: 't_timeline',
      anchor: 'sa.12.timeline',
      says: 'One fictional festival day, from setup to late afternoon. Tap LATER to move to the next step. Nothing is timed.',
    },
    {
      id: 't_key',
      anchor: 'sa.12.key',
      says: 'The key names the timeline step, weather panel, wind threshold, thunder clock, shelters and stop-work symbol. That symbol marks a step where a wrong answer is a safety failure.',
    },
    {
      id: 't_weather',
      anchor: 'sa.12.weather',
      says: 'The weather panel is fictional. It shows the forecast, and the wind against the threshold in the event plan.',
    },
    {
      id: 't_thunder_clock',
      anchor: 'sa.12.thunder_clock',
      says: 'The thunder clock counts from the last thunder. Each new thunder starts it again.',
    },
    {
      id: 't_shelter',
      anchor: 'sa.12.shelter',
      says: 'Substantial shelter is marked on the site plan. Tents, open-sided shelters and the stage are marked as places that do not count as shelter.',
    },
    {
      id: 't_checks',
      anchor: 'sa.12.checks',
      says: 'The quick checks come at the end of the page. Answer each one to finish the lesson.',
    },
  ],
  introduces: ['timeline', 'key', 'weather', 'thunder_clock', 'shelter', 'stop_work'],
  walkthrough: [
    {
      id: 'open_forecast',
      anchor: ['sa.12.timeline', 'sa.12.weather'],
      do: 'Open “8:00 a.m. Setup: storms in the forecast”.',
      notice: 'The forecast warns of thunderstorms and strong gusts in the afternoon.',
      why: 'The weather plan is found early, before it is needed.',
      target: { control: 'card', value: 's12_card_forecast' },
      showMe: false,
    },
    {
      id: 'open_heatstroke',
      anchor: ['sa.12.timeline', 'sa.12.stop_work'],
      do: 'Open “1:45 p.m. A crew member is confused”.',
      notice: 'The crew member is confused, unsteady and slurring words after hours of lifting in full sun.',
      why: 'Confusion in the heat can be a medical emergency.',
      target: { control: 'card', value: 's12_card_heatstroke' },
      showMe: false,
    },
    {
      id: 'open_thunder',
      anchor: ['sa.12.timeline', 'sa.12.shelter'],
      do: 'Open “3:40 p.m. Thunder”.',
      notice: 'The site plan marks which places are substantial shelter and which are not.',
      why: 'Only substantial shelter counts as a lightning shelter.',
      target: { control: 'card', value: 's12_card_thunder' },
      showMe: false,
    },
    {
      id: 'open_thunder_again',
      anchor: ['sa.12.timeline', 'sa.12.thunder_clock'],
      do: 'Open “4:10 p.m. Thunder again”.',
      notice: 'The THUNDER CLOCK reads 20 MIN until this card is answered correctly. Then it reads BACK TO 0.',
      why: 'Each new thunder restarts the 30-minute wait.',
      target: { control: 'card', value: 's12_card_thunder_again' },
      showMe: false,
    },
    {
      id: 'open_clearing',
      anchor: 'sa.12.timeline',
      do: 'Open “4:45 p.m. The sky clears”.',
      notice: '35 minutes have passed since the last thunder, but nobody has given the all-clear or checked the wet power gear and the stage.',
      why: 'Work resumes only when every condition in the plan is confirmed and the decision-maker gives the all-clear.',
      target: { control: 'card', value: 's12_card_clearing' },
      showMe: false,
    },
  ],
};
