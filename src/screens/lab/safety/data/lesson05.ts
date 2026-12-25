/**
 * Pro Audio Safety Lab — Lesson 5, "Lifting and moving audio equipment"
 * (spec §6 Lesson 5). Pure data, zero React.
 *
 * Cards: the Load-in planner. The spec's five fictional, illustrative items
 * (8 kg / 18 lb mic case with good grips; 25 kg / 55 lb awkward console case;
 * 48 kg / 106 lb powered sub with handles; 90 kg / 198 lb rolling rack;
 * 110 kg / 243 lb transport case), plus the route/destination check, the
 * crew-lead "ready / lift / stop / lower" team lift with hands and feet clear
 * of pinch points, and the no-resources case (wait and escalate). No mass is
 * ever declared acceptable for a lone worker; no lifting equation is used as
 * a personal approval. People are drawn as round position marks; no bodies, no hands (S10).
 */
import type { SafetyLessonDef } from '../labTypes';

export const SAFETY_LESSON_05: SafetyLessonDef = {
  id: 's05_lifting',
  num: 5,
  title: 'Lifting and moving audio equipment',
  purpose:
    'Moving gear can cause strains, sprains, crushed fingers and injuries that build up over years. Many of them are prevented by planning the move before anyone touches the load.',
  points: [
    'Many things decide how hard a lift is: weight, size, grip, where the weight sits in the load (its center of mass), posture, how often you repeat it, fatigue, space, the ground and each person’s own ability. No weight is right for every person.',
    'Plan the route and the destination first: slopes, thresholds (the raised strips across doorways), doors, stairs and where the load will be set down. A destination that is not ready turns a short carry into a long hold.',
    'Split the load into smaller pieces where it is designed to come apart, and use suitable carts, hand trucks, casters or more people. When a rated handling aid can do the job, use it instead of lifting by hand.',
    'When lifting, keep the load close and your feet stable. Avoid twisting or reaching, and move smoothly. Never lift by connectors or handles not meant for carrying, and never shoulder-carry an unsupported heavy case.',
    'A team lift has one leader calling “ready”, “lift”, “stop” and “lower”, with everyone’s hands and feet kept clear of pinch points between cases, walls and doorframes.',
    'If the right aid or people are not available, wait and ask the crew lead. If a move needs a handling plan from a qualified person, do not start until that plan is in place.',
  ],
  figure: {
    caption:
      'A load-in map from a truck to a stage with a ramp, a door threshold and a tight corner. Five fictional equipment cards show each item’s illustrative mass in kg and lb, its grips or handles, and whether it rolls. Crew are shown as round position marks beside a cart and a hand truck, with a mark labeled CREW LEAD near the riser.',
    key: [
      'Equipment card (illustrative mass, kg / lb)',
      'Grip or handle (rated for carrying, or NOT for carrying)',
      'Casters (rolls / does not roll)',
      'Route: ramp, threshold, corner',
      'Set-down area at the destination',
      'Cart and hand truck (rated handling aids)',
      'Crew lead (calls ready / lift / stop / lower)',
      'Pinch point marker',
    ],
  },
  interaction: {
    kind: 'cards',
    unit: 's05_task',
    intro:
      'A fictional load-in. Every mass is illustrative. For each item, check the load and its handles, the route, slopes and thresholds, the destination, the help available, and whether a qualified person needs to plan the move. More than one plan can control the risk. No number on a card makes a load right for one person to lift alone.',
    cards: [
      {
        id: 's05_card_mic_case',
        title: 'Microphone case, 8 kg / 18 lb',
        details: [
          'A compact case with two good carry grips. The route is level and short; the destination table is clear.',
          'Illustrative mass only.',
        ],
        choices: [
          {
            id: 'b_stack_three',
            text: 'Stack three on top of each other and carry them all at once to save trips, holding the top case steady with your chin',
            why: 'A stack blocks your view, raises the weight and makes the load unstable. Fewer trips is not the goal.',
          },
          {
            id: 'c_one_handle',
            text: 'Carry it by one hand at arm’s length while also carrying a stand, so you can get everything in one trip',
            why: 'A load held far from the body and off to one side strains the back and shoulder. Keep it close.',
          },
          {
            id: 'a_check_carry',
            text: 'Check the grips and the route, then carry it close with a firm footing if it is manageable for you, or put it on a cart',
            why: 'Right. Even a light, easy case gets a quick check of route and grips, and the choice still depends on the person.',
          },
        ],
        correctId: 'a_check_carry',
      },
      {
        id: 's05_card_console',
        title: 'Console case, 25 kg / 55 lb, awkward',
        details: [
          'A wide, flat case with the weight at one end. The handles are recessed and shallow.',
          'The route has one door threshold.',
        ],
        choices: [
          {
            id: 'a_shoulder',
            text: 'Hoist it onto one shoulder and walk it in, heavy end to the front, so you can see the threshold as you step over',
            why: 'An unsupported shoulder carry of an awkward load puts your spine and balance at risk, and if you slip, you have no safe way to put the case down.',
            dangerous: true,
          },
          {
            id: 'b_two_or_cart',
            text: 'Use a cart over the threshold, or two people with a leader calling the lift and a plan for who takes the heavy end',
            why: 'Right. Awkward shape and uneven weight make a handling aid or a planned two-person carry the better choice.',
          },
          {
            id: 'c_twist',
            text: 'Lift it from the truck bed and twist at the waist to hand it down, so the person below can take it without moving',
            why: 'Twisting while holding a load is a common cause of back injury. Turn with your feet, or use an aid.',
          },
        ],
        correctId: 'b_two_or_cart',
      },
      {
        id: 's05_card_sub',
        title: 'Powered subwoofer, 48 kg / 106 lb, with handles',
        details: [
          'Two rated side handles. A built-in power connector panel on the back.',
          'A crew member is free to help; a hand truck is available.',
        ],
        choices: [
          {
            id: 'c_aid_team',
            text: 'Move it on the hand truck, or as a two-person lift by the rated handles with a leader calling the lift',
            why: 'Right. Use the mechanical aid where you can. When you must lift, use the rated handles and a coordinated team.',
          },
          {
            id: 'a_by_connector',
            text: 'Grab it by the power connector panel on the back for a better grip than the handles',
            why: 'Connectors and panels are not carrying points. They can break, and the load can drop.',
          },
          {
            id: 'b_solo',
            text: 'Lift it alone; the two rated handles make it easy for one person, as long as you bend your knees',
            why: 'Handles make a load easier to grip, not lighter. Lifting a heavy item alone when help and an aid are available is an unnecessary risk.',
          },
        ],
        correctId: 'c_aid_team',
      },
      {
        id: 's05_card_rack',
        title: 'Rolling rack, 90 kg / 198 lb',
        details: [
          'A rack case on casters. The route includes a short ramp down to the stage door.',
          'All four casters are in good condition and rated for the case.',
        ],
        choices: [
          {
            id: 'b_lift_down',
            text: 'Lift it off its casters with two people and carry it down the ramp to the door, one at each end',
            why: 'Lifting a heavy rolling case off its casters gives up the help they provide and puts its full weight on the people carrying it.',
          },
          {
            id: 'a_roll_controlled',
            text: 'Roll it with two people, one guiding at the downhill end from the side, never in front of it on the ramp',
            why: 'Right. Casters are the handling aid here, and a second person controls speed without standing in the case’s path.',
          },
          {
            id: 'c_let_roll',
            text: 'Give it a push at the top and let it roll down to the stage door, where someone can catch it',
            why: 'An uncontrolled rolling case can crush anyone in its path, and stopping it by hand means standing in that path.',
            dangerous: true,
          },
        ],
        correctId: 'a_roll_controlled',
      },
      {
        id: 's05_card_transport',
        title: 'Transport case, 110 kg / 243 lb',
        details: [
          'A large case with no casters. The venue cart is rated below the case’s mass.',
          'Two crew members are available.',
        ],
        choices: [
          {
            id: 'a_weak_cart',
            text: 'Use the venue cart anyway; a cart’s rating has a margin, so it will probably hold',
            why: 'A cart rated below the load can fail or tip. A handling aid has to be rated for what it carries.',
            dangerous: true,
          },
          {
            id: 'c_hold_plan',
            text: 'Hold the move and ask the crew lead for a suitably rated aid and enough crew',
            why: 'Right. When the aids and the crew do not match the load, wait and ask the crew lead for what you need.',
          },
          {
            id: 'b_two_lift',
            text: 'Have two people carry it straight across the room, resting whenever they need to',
            why: 'A load this heavy with no suitable aid needs a proper plan, not a long two-person carry.',
          },
        ],
        correctId: 'c_hold_plan',
        critical: true,
      },
      {
        id: 's05_card_route',
        title: 'The destination is not ready',
        details: [
          'You are about to wheel the rack in, but the stage set-down area is still covered with open cases and cables.',
        ],
        choices: [
          {
            id: 'a_go_anyway',
            text: 'Start moving and clear a spot when you get there',
            why: 'Arriving with a heavy load and nowhere to put it means holding it, or setting it down somewhere it does not belong.',
          },
          {
            id: 'c_leave_doorway',
            text: 'Park it in the doorway for now',
            why: 'A heavy case in a doorway blocks a route and possibly an exit.',
          },
          {
            id: 'b_clear_first',
            text: 'Wait, clear the path and the set-down area first, then move',
            why: 'Right. Plan the route and the destination before the load moves.',
          },
        ],
        correctId: 'b_clear_first',
      },
      {
        id: 's05_card_team',
        title: 'Team lift onto a riser',
        details: [
          'Four crew will lift a case onto a low riser next to another case.',
          'There is a narrow gap between the two cases.',
        ],
        choices: [
          {
            id: 'a_leader_calls',
            text: 'One leader calls each move, and everyone keeps hands and feet out of the gap',
            why: 'Right. One clear voice keeps the lift together, and the gap between cases is a pinch point no one reaches into.',
          },
          {
            id: 'b_count_own',
            text: 'Everyone lifts when they feel ready, so no one is rushed into it',
            why: 'An uncoordinated lift shifts the weight onto whoever is still lifting and can drop the load.',
          },
          {
            id: 'c_guide_gap',
            text: 'Guide it into place by reaching into the gap as it lowers',
            why: 'Never reach into a gap that is closing. Fingers trapped between cases can be crushed.',
            dangerous: true,
          },
        ],
        correctId: 'a_leader_calls',
      },
      {
        id: 's05_card_alone',
        title: 'Told to do it alone',
        details: [
          'Late in the day, you are told to move the 48 kg / 106 lb sub up a short flight of stairs alone. No aid is available and everyone else is busy.',
        ],
        choices: [
          {
            id: 'a_do_it',
            text: 'Do it; it is just a few steps, and everyone else is busy',
            why: 'Stairs with a heavy load and no help add fall and strain risk. Refuse the unsupported solo lift.',
            dangerous: true,
          },
          {
            id: 'c_drag',
            text: 'Drag it up the stairs one step at a time, resting on each step',
            why: 'If your grip slips while you drag it, the load slides back down the stairs onto anyone below, and dragging damages the gear. It is still an unsupported solo move.',
          },
          {
            id: 'b_wait_escalate',
            text: 'Say you will not move it alone, and ask the crew lead for help or an aid',
            why: 'Right. Refusing an unsupported solo lift is a professional answer. Waiting for help is better than an injury.',
          },
        ],
        correctId: 'b_wait_escalate',
        critical: true,
      },
    ],
  },
  checks: [
    {
      id: 's05_q1',
      prompt: 'A rated hand truck is available and the route is level. What is the best way to move a heavy case?',
      choices: [
        {
          id: 'b_carry',
          text: 'Carry it; handling aids are slower',
          why: 'Saving a minute is not worth a strain injury. Use the aid.',
        },
        {
          id: 'c_strongest',
          text: 'Find the strongest person to carry it',
          why: 'Strength does not remove the risk. The hand truck does more to lower it.',
        },
        {
          id: 'a_aid',
          text: 'Use the hand truck',
          why: 'Right. A suitable mechanical aid removes unnecessary lifting.',
        },
      ],
      correctId: 'a_aid',
    },
    {
      id: 's05_q2',
      prompt: 'Two cases are being lowered side by side with a narrow gap between them. What is the hazard?',
      choices: [
        {
          id: 'a_none',
          text: 'None; the cases are padded, so a hand between them is safe enough',
          why: 'Padding on the outside does not stop a closing gap from trapping fingers.',
        },
        {
          id: 'b_pinch',
          text: 'Fingers or feet trapped in the closing gap between the cases',
          why: 'Right. Keep hands and feet clear of any gap that is closing.',
        },
        {
          id: 'c_noise',
          text: 'The noise of the cases bumping, which can damage hearing',
          why: 'Noise is not the concern here. The closing gap is a crush point.',
        },
      ],
      correctId: 'b_pinch',
    },
    {
      id: 's05_q3',
      prompt: 'What happens before a heavy case is moved?',
      choices: [
        {
          id: 'b_plan',
          text: 'Plan the route, the destination, the help and the aids',
          why: 'Right. Plan the movement before touching the equipment.',
        },
        {
          id: 'a_lift_first',
          text: 'Lift it to feel the weight, then decide',
          why: 'A test lift is still a lift. Plan the route, the destination, the help and the aids first.',
        },
        {
          id: 'c_ask_later',
          text: 'Start moving and ask for help if it gets hard',
          why: 'Help is arranged before the load is off the ground, not halfway up a ramp.',
        },
      ],
      correctId: 'b_plan',
    },
    {
      id: 's05_q4',
      prompt: 'You are asked to lift a heavy, awkward case alone with no aid. What do you do?',
      choices: [
        {
          id: 'b_belt',
          text: 'Wear a back belt, bend your knees and do it carefully',
          why: 'A belt does not make an unsupported heavy lift acceptable. Get help or an aid.',
        },
        {
          id: 'c_quick',
          text: 'Do it quickly before anyone sees, so the job stays on time',
          why: 'Speed and secrecy add risk and hide the problem from the person who could fix it.',
        },
        {
          id: 'a_refuse',
          text: 'Decline the solo lift and ask for help or a suitable aid',
          why: 'Right. Refuse an unsupported solo lift of a heavy load, respectfully and clearly.',
        },
      ],
      correctId: 'a_refuse',
    },
  ],
  checkUnit: 's05_check',
  takeaway: 'Plan the movement before touching the equipment.',
  // Exact live glossary names only (Comp A check 2026-11-29 + cable lab list 2026-08-15); unverified names dropped.
  glossary: [],
  details: [
    {
      title: 'Why there is no “safe weight”',
      body: [
        'Ergonomics research uses lifting equations to judge how demanding a specific task is, under stated assumptions about posture, distance, height, frequency and grip. Those results describe a task. They do not say that the task is safe for any particular person.',
        'This lab uses no lifting equation and never names a mass that anyone can lift alone. The plan, the aids and the people available decide how a load is moved.',
      ],
    },
    {
      title: 'Units',
      body: [
        'Masses in this lab are illustrative and shown in kilograms with pounds beside them (1 kg ≈ 2.2 lb).',
      ],
    },
  ],
  tour: [
    {
      id: 't_map',
      anchor: 'sa.05.map',
      says: 'The load-in map runs from the truck to the stage, past a ramp, a threshold and a tight corner.',
    },
    {
      id: 't_key',
      anchor: 'sa.05.key',
      says: 'The key names the equipment cards, handles, casters, the route, the set-down area, aids and pinch points (gaps that can trap a hand or a foot).',
    },
    {
      id: 't_cards',
      anchor: ['sa.05.cards', 'sa.05.choices'],
      says: 'Each card is one item or one moment of the move. Every mass is an example. The plan matters, not the number.',
    },
    {
      id: 't_lead',
      anchor: 'sa.05.lead',
      says: 'The crew lead calls ready, lift, stop and lower, so a team lift moves together.',
    },
    {
      id: 't_alert',
      anchor: 'sa.05.alert',
      says: 'A card marked STOP-WORK DECISION is one where a wrong answer would put someone under or beside a load that is not under control.',
    },
    {
      id: 't_checks',
      anchor: 'sa.05.checks',
      says: 'The quick checks come at the end of the page. Answer each one to finish the lesson.',
    },
  ],
  introduces: ['map', 'key', 'cards', 'choices', 'lead', 'alert', 'pinch'],
  walkthrough: [
    {
      id: 'plan_console',
      anchor: ['sa.05.card_console', 'sa.05.map'],
      do: 'On the card “Console case, 25 kg / 55 lb, awkward”, pick the plan that fits.',
      notice: 'The weight sits at one end of the case, the handles are shallow, and the route has a door threshold.',
      why: 'An awkward shape and uneven weight call for a cart or a planned two-person carry.',
      target: { control: 's05_card_console', value: 'b_two_or_cart' },
      showMe: false,
    },
    {
      id: 'plan_transport',
      anchor: ['sa.05.card_transport', 'sa.05.alert'],
      do: 'On the card “Transport case, 110 kg / 243 lb”, pick the plan that fits.',
      notice: 'The answer holds the move and asks the crew lead for an aid rated for the case and enough crew.',
      why: 'When the aids and the crew do not match the load, hold the move and ask the crew lead for what is missing.',
      target: { control: 's05_card_transport', value: 'c_hold_plan' },
      showMe: false,
    },
    {
      id: 'team_lift',
      anchor: ['sa.05.card_team', 'sa.05.lead', 'sa.05.pinch'],
      do: 'On the card “Team lift onto a riser”, pick how the team lifts.',
      notice: 'There is a narrow gap between the two cases: a pinch point.',
      why: 'One leader’s calls keep the lift together, and no one reaches into a gap that is closing.',
      target: { control: 's05_card_team', value: 'a_leader_calls' },
      showMe: false,
    },
    {
      id: 'refuse_solo',
      anchor: ['sa.05.card_alone'],
      do: 'On the card “Told to do it alone”, pick the answer that fits.',
      notice: 'The answer says no to the solo lift and asks the crew lead for help or a handling aid.',
      why: 'Refusing a solo lift with no support is a professional answer. Waiting for help costs less than an injury.',
      target: { control: 's05_card_alone', value: 'b_wait_escalate' },
      showMe: false,
    },
  ],
};
