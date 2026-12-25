/**
 * Pro Audio Safety Lab — Lesson 3, "Protecting performers, clients and
 * audiences" (spec §5 Lesson 3). Pure data, zero React. NO SOUND (S7).
 *
 * Cards: the Monitor Safety Console as a sequence of decisions over the spec's
 * state model (path muted/unmuted; listener wearing/not; routing verified/not;
 * test authorized/not; output low/high, relative only; limiter configured/
 * unknown; performer warned/not; feedback fault active/inactive): controlled
 * starting condition, mute before patching, verify routing without a listener,
 * warn before any test signal, bring up gradually with consent, the unexpected
 * spike (mute, warn, find the cause, re-verify), the limiter assumption, the
 * one-earbud request, and the audience mini-case. The relative meter is a
 * visual model only; dBFS, fader positions and limiter settings are never
 * shown as calibrated exposure. No universal IEM limiter number.
 * The international venue guideline is described, not named (S9).
 */
import type { SafetyLessonDef } from '../labTypes';

export const SAFETY_LESSON_03: SafetyLessonDef = {
  id: 's03_monitors_audience',
  num: 3,
  title: 'Protecting performers, clients and audiences',
  purpose:
    'The person running the audio decides what reaches other people’s ears. Part of the job is to prevent unexpected sound that is too loud, instead of waiting for someone to complain.',
  points: [
    'In-ear monitors (IEMs) depend on fit: a good seal blocks outside sound so less level is needed, while a poor fit tempts people to turn the level up. The mix itself (stereo or mono), the headphone amplifier and the cue send (the console control that sets how much of each sound goes to that listener) all change what reaches the ear.',
    'Start controlled: outputs muted and turned down, routing verified, and the performer warned before any test signal. Mute an output before patching or changing routing, and follow the maker’s power-on order.',
    'Never test audio in a person’s ears. Verify a signal on meters or your own controlled listening first, then bring the level up gradually with the performer’s consent and feedback.',
    'A limiter caps the output of a device; it is not proof that the sound at the ear is at a reasonable level. The level at the eardrum depends on the earpiece, how well it fits and how the system is calibrated, so no single limiter number fits everyone. Use appropriate measurement and trained oversight.',
    'If an unexpected spike or feedback happens: mute at once, warn the people affected, find the cause and re-verify before resuming. Console meters, faders and dBFS readings (digital level numbers inside the console) are not calibrated sound levels at the ear.',
    'Audiences need protection too: good system design and coverage, keeping people back from speakers, lower levels where appropriate (especially for children), level monitoring, hearing protection on offer, quiet zones and clear information. An international guideline for venues sets a maximum level for audiences. It is a ceiling, not a target, and not a worker’s allowance.',
  ],
  figure: {
    caption:
      'A schematic monitor console page: a monitor path from the console through an IEM (in-ear monitor) transmitter to a listener shown as a box labeled LISTENER, with an in-ear pack and earphones drawn inside it. Status tags show the condition of each part of the setup, and a relative level meter (a visual model, not a sound level) sits beside the output. A second panel shows an audience area in front of speakers.',
    key: [
      'Monitor path: console, then transmitter, then listener',
      'Path MUTED / UNMUTED tag',
      'Listener WEARING / NOT WEARING tag',
      'Routing VERIFIED / UNVERIFIED tag',
      'Test AUTHORIZED / NOT AUTHORIZED tag',
      'Relative output meter (LOW … HIGH, not dB at the ear)',
      'Limiter CONFIGURED / UNKNOWN tag',
      'Performer WARNED / NOT WARNED tag',
      'FEEDBACK FAULT marker',
      'Audience area, speaker zone and quiet zone',
    ],
  },
  interaction: {
    kind: 'cards',
    unit: 's03_task',
    intro:
      'You are setting up a fictional vocalist’s in-ear monitor mix at soundcheck. Each card is one moment and states its own status in words. Four of the cards change the tags on the drawing. “Starting condition”, “Verifying the signal” and “Before a test signal on stage” each set their own tags, and you can do them in any order. Once those three are right, “Bringing the mix up” turns the status to LISTENING. The meter is a relative visual model only, and no sound plays. More than one order can work; what matters is that no one is exposed to an untested or unexpected signal.',
    cards: [
      {
        id: 's03_card_start',
        title: 'Starting condition',
        details: [
          'Status: path UNMUTED, output HIGH from last night, routing UNVERIFIED, limiter UNKNOWN.',
          'The vocalist is walking to the stage with the earpieces in.',
        ],
        choices: [
          {
            id: 'b_play_check',
            text: 'Play some music at last night’s level so the vocalist can say whether it works, and turn it down if they wave',
            why: 'That sends an unverified signal at last night’s level into someone’s ears. Verify before anyone listens.',
            dangerous: true,
          },
          {
            id: 'a_mute_down',
            text: 'Mute the path, bring the output down, and ask the vocalist to wait with the earpieces out until routing is checked',
            why: 'Right. A controlled starting condition comes first: muted, down, and no listener on an unverified path.',
          },
          {
            id: 'c_trust_last',
            text: 'Leave everything as it is: it worked yesterday with the same vocalist, and nobody has touched the routing since',
            why: 'Someone may have changed the patch or the level since. Each session starts from a controlled, verified state.',
          },
        ],
        correctId: 'a_mute_down',
      },
      {
        id: 's03_card_patch',
        title: 'Changing a patch',
        details: [
          'You need to move the vocalist’s mix to a different amplifier channel.',
          'Status: path UNMUTED, listener NOT WEARING.',
        ],
        choices: [
          {
            id: 'a_hot_patch',
            text: 'Swap the cables quickly while the path is live, since no one is wearing the earpieces',
            why: 'Patching a live path can create loud pops or route the wrong signal. Mute first, even with no listener.',
          },
          {
            id: 'c_tell_later',
            text: 'Patch it now and tell the vocalist afterward what changed and why',
            why: 'The vocalist should hear about changes before they put the earpieces back in, not after.',
          },
          {
            id: 'b_mute_patch',
            text: 'Mute the output, change the patch, then verify the new routing before anyone listens',
            why: 'Right. Mute before patching, then re-verify. A changed path is an unverified path.',
          },
        ],
        correctId: 'b_mute_patch',
      },
      {
        id: 's03_card_verify',
        title: 'Verifying the signal',
        details: [
          'Status: routing UNVERIFIED, listener NOT WEARING, test NOT AUTHORIZED.',
          'You want to confirm the mix reaches the right amplifier channel.',
        ],
        choices: [
          {
            id: 'b_ask_wear',
            text: 'Ask the vocalist to put the earpieces in and tell you if they hear it',
            why: 'That makes a person the test equipment for an unverified signal. Never test audio in someone’s ears.',
            dangerous: true,
          },
          {
            id: 'c_assume',
            text: 'Skip it; the labels on the patch bay (the panel where cables are plugged in to connect equipment) are probably right',
            why: 'Labels can be wrong or out of date. Routing is verified, not assumed.',
          },
          {
            id: 'a_meters_cue',
            text: 'Check it on the meters and on your own cue at a low, controlled level, with no one wearing the earpieces',
            why: 'Right. Verify on meters or by listening yourself at a low, controlled level, never through someone else’s ears.',
          },
        ],
        correctId: 'a_meters_cue',
      },
      {
        id: 's03_card_test_signal',
        title: 'Before a test signal on stage',
        details: [
          'You want to run a test signal through the wedges (the floor monitor speakers that face the performers). Two performers are tuning near them.',
          'Status: performer NOT WARNED, test NOT AUTHORIZED.',
        ],
        choices: [
          {
            id: 'a_just_send',
            text: 'Send it at a low level without stopping them; it is only a test',
            why: 'An unannounced signal can startle people or come out far louder than expected. Communicate first.',
          },
          {
            id: 'b_announce',
            text: 'Say what you will send and when, get the stage lead’s go-ahead, then start low',
            why: 'Right. Communication comes before any test signal, and the start is quiet and controlled.',
          },
          {
            id: 'c_earplugs',
            text: 'Hand them earplugs and send it at full level without saying anything',
            why: 'PPE does not replace warning people. Tell them before the signal, then start low.',
          },
        ],
        correctId: 'b_announce',
      },
      {
        id: 's03_card_bring_up',
        title: 'Bringing the mix up',
        details: [
          'Status: routing VERIFIED, limiter CONFIGURED, performer WARNED, path MUTED, output LOW.',
          'The vocalist is wearing the earpieces with a good fit and is ready.',
        ],
        choices: [
          {
            id: 'a_gradual',
            text: 'Unmute at the low setting and raise it gradually, asking the vocalist how it sounds and stopping where they are comfortable',
            why: 'Right. Raising the level gradually, with the vocalist’s consent, lets them tell you to stop before it is too loud.',
          },
          {
            id: 'b_snap_up',
            text: 'Unmute straight to last night’s level to save time, and bring it down from there if the vocalist asks you to',
            why: 'Jumping to a level the listener has not agreed to removes the chance to stop before it is too loud.',
            dangerous: true,
          },
          {
            id: 'c_limiter_max',
            text: 'Push it high so the vocalist hears every detail: the limiter will stop anything harmful to their ears',
            why: 'A limiter caps the output; it does not prove the level at the ear is reasonable. Bring it up gradually.',
          },
        ],
        correctId: 'a_gradual',
      },
      {
        id: 's03_card_spike',
        title: 'Unexpected spike in the cue',
        details: [
          'Mid-soundcheck, the relative meter jumps to the top and the FEEDBACK FAULT marker lights.',
          'The vocalist flinches and reaches for the earpieces.',
        ],
        choices: [
          {
            id: 'c_mute_verify',
            text: 'Mute at once, warn the vocalist, find the cause, and re-verify the path before unmuting',
            why: 'Right. Mute, communicate, correct, verify, then resume. Never unmute until the path is verified again.',
          },
          {
            id: 'a_pull_down',
            text: 'Pull the fader down a little and keep going, watching the meter for another jump',
            why: 'The cause is unknown and may come back louder. Mute first, then investigate.',
          },
          {
            id: 'b_wait',
            text: 'Wait a moment to see whether it settles on its own before changing anything',
            why: 'Every second of an uncontrolled spike reaches the listener’s ears. Mute immediately.',
            dangerous: true,
          },
        ],
        correctId: 'c_mute_verify',
        critical: true,
      },
      {
        id: 's03_card_one_ear',
        title: 'One earpiece out',
        details: [
          'The vocalist takes the left earpiece out to hear the room and asks for much more level in the right.',
        ],
        choices: [
          {
            id: 'a_turn_up',
            text: 'Turn the right side up until they are happy; they know best what they need to hear, and one loud ear is fine while the other ear is out',
            why: 'With one ear open, the other is pushed to make up the difference, often to excessive levels. Never compensate this way.',
            dangerous: true,
          },
          {
            id: 'c_refuse_silent',
            text: 'Ignore the request and leave the mix as it is, since one ear is their choice and it is not your job to talk performers out of it',
            why: 'Ignoring a performer’s request damages trust and leaves the problem in place. Offer a safer alternative.',
          },
          {
            id: 'b_talk',
            text: 'Talk with them: offer more room sound in the mix (an ambient mic, a microphone that picks up the room) and a better fit, rather than raising one side',
            why: 'Right. The real need is hearing the room. Meet it in the mix and with fit, not by driving one ear harder.',
          },
        ],
        correctId: 'b_talk',
      },
      {
        id: 's03_card_audience',
        title: 'Audience near the speakers',
        details: [
          'At a fictional all-ages concert, the front rows sit right against the main speakers and the coverage is uneven; the back is quiet.',
          'The organizer suggests turning the whole system up so the back can hear.',
        ],
        choices: [
          {
            id: 'a_turn_up',
            text: 'Turn it up so the back can hear; the front rows chose their seats and can move back if it gets too loud, and the show only lasts one evening anyway',
            why: 'That raises exposure for the people already closest. The operator is responsible for preventing excessive sound.',
          },
          {
            id: 'c_earplugs_only',
            text: 'Hand out earplugs at the door and turn the whole system up for the back rows, as the organizer suggests, since earplugs protect everyone well enough without any other change to the system',
            why: 'Hearing protection helps, but it comes after better coverage, distance and level control, not instead of them.',
          },
          {
            id: 'b_layered',
            text: 'Improve coverage instead (aim speakers, add fill speakers for quiet areas), keep people back from the speakers, keep levels moderate and monitored, offer hearing protection, a quiet zone and information',
            why: 'Right. Several layers together: better design first, then distance, level, monitoring, protection and information. Children especially benefit from lower levels.',
          },
        ],
        correctId: 'b_layered',
      },
    ],
  },
  checks: [
    {
      id: 's03_q1',
      prompt: 'A sudden spike hits a performer’s headphones. What comes first?',
      choices: [
        {
          id: 'a_mute',
          text: 'Mute the path immediately, then warn, find the cause and re-verify',
          why: 'Right. Muting ends the exposure; the cause is found and checked before anyone listens again.',
        },
        {
          id: 'b_eq',
          text: 'Reach for the EQ to remove the problem frequency before it happens again',
          why: 'That can come later. Mute first, because muting ends the exposure.',
        },
        {
          id: 'c_ask',
          text: 'Ask the performer whether it was too loud for them to carry on',
          why: 'Mute first, then communicate. Asking while it continues keeps them exposed.',
        },
      ],
      correctId: 'a_mute',
    },
    {
      id: 's03_q2',
      prompt: 'What happens before a test tone or test signal is sent?',
      choices: [
        {
          id: 'a_nothing',
          text: 'Nothing special; a test tone is quiet and lasts only a moment, so nobody nearby needs to know',
          why: 'Test signals can come out far louder than expected through an unverified path. Communicate first.',
        },
        {
          id: 'b_warn',
          text: 'Mute and verify the routing, tell the people nearby what is coming and when, get the go-ahead, then start low',
          why: 'Right. Verify the path, tell people, and start low, so no one is surprised by the sound.',
        },
        {
          id: 'c_limiter',
          text: 'Make sure a limiter is on; with a limiter in the path, that is enough to protect everyone nearby',
          why: 'A limiter is not a warning and not proof of a reasonable level at anyone’s ears.',
        },
      ],
      correctId: 'b_warn',
    },
    {
      id: 's03_q3',
      prompt: 'How does a guideline for audiences at venues differ from a workplace exposure model for crew?',
      choices: [
        {
          id: 'b_different',
          text: 'Audience guidance sets a maximum for the public, not a target and not a worker’s allowance; a worker’s daily dose is planned separately',
          why: 'Right. An audience maximum is not a level to aim for, and local limits may be stricter. Crew exposure is planned with its own model.',
        },
        {
          id: 'a_same',
          text: 'They are the same thing with different names, so a single number covers both the crew and the public, all day long, at every show',
          why: 'They answer different questions: one guides what audiences experience, the other estimates a worker’s daily dose.',
        },
        {
          id: 'c_target',
          text: 'The audience guideline’s maximum level is the level the show should reach, and the crew can work at it all day as well',
          why: 'It is a ceiling, not a goal. Lower levels are often appropriate, especially for children.',
        },
      ],
      correctId: 'b_different',
    },
  ],
  checkUnit: 's03_check',
  takeaway:
    'The audio operator is responsible for preventing unexpected excessive sound, not merely responding to complaints.',
  // Exact live glossary names only (Comp A check 2026-11-29 + cable lab list 2026-08-15); unverified names dropped.
  glossary: [],
  details: [
    {
      title: 'Audience guidance at venues and events',
      body: [
        'An international guideline for venues and events describes six features: a maximum recommended level of 100 dB as an A-weighted average over any 15 minutes; live level monitoring and recording with suitable equipment; optimized room acoustics and sound system; hearing protection available with guidance; quiet zones; and information and training.',
        'That level is a maximum, not a target or a guarantee, and it is not a worker’s dose allowance. Local limits may be stricter. Lower levels suit many events, especially for children and other vulnerable listeners.',
        'This lab does not judge whether any venue meets a rule.',
      ],
    },
    {
      title: 'Why no single limiter number',
      body: [
        'The sound level at the eardrum from an in-ear monitor depends on the earpiece, how well it fits, the amplifier and its settings. The same console setting can be very different in two people’s ears.',
        'That is why this lab gives no universal limiter threshold. On a real system, trained people take proper measurements and set the limits.',
      ],
    },
    {
      title: 'Power-on order',
      body: [
        'Many systems are switched on from the source end first and the amplifiers last, and off in the reverse order, so that switching pops do not reach speakers or ears. The maker’s instructions for each system decide the actual order.',
      ],
    },
  ],
  tour: [
    {
      id: 't_path',
      anchor: 'sa.03.path',
      says: 'The monitor path runs from CONSOLE through IEM TRANSMITTER (IEM means in-ear monitor; it sends the mix by radio) to LISTENER, the person who wears the earpieces.',
    },
    {
      id: 't_key',
      anchor: 'sa.03.key',
      says: 'The key names every status tag, the relative meter, the feedback marker and the audience zones.',
    },
    {
      id: 't_status',
      anchor: ['sa.03.status', 'sa.03.meter'],
      says: 'Six status tags show the state of the path: PATH, LISTENER, ROUTING, TEST, LIMITER and PERFORMER. The meter is relative: it only goes from LOW to HIGH. It does not show the level at the ear.',
    },
    {
      id: 't_cards',
      anchor: ['sa.03.cards', 'sa.03.choices', 'sa.03.alert'],
      says: 'Each card is one moment at soundcheck. Pick what to do. On a card marked STOP-WORK DECISION, a wrong pick shows in a red STOP WORK box.',
    },
    {
      id: 't_audience',
      anchor: 'sa.03.audience',
      says: 'The last card turns from one performer to a whole audience in front of the speakers.',
    },
    {
      id: 't_checks',
      anchor: 'sa.03.checks',
      says: 'The quick checks come at the end of the page. Answer each one to finish the lesson.',
    },
  ],
  introduces: ['path', 'key', 'status', 'meter', 'cards', 'choices', 'alert', 'audience'],
  walkthrough: [
    {
      id: 'set_start',
      anchor: ['sa.03.card_start', 'sa.03.status'],
      do: 'On the card “Starting condition”, pick what to do first.',
      notice: 'The PATH tag now reads MUTED and the LISTENER tag reads NOT WEARING, and the relative meter reads LOW. The ROUTING tag still reads UNVERIFIED.',
      why: 'Every session starts muted, turned down and verified, before anyone listens.',
      target: { control: 's03_card_start', value: 'a_mute_down' },
      showMe: false,
    },
    {
      id: 'verify_signal',
      anchor: ['sa.03.card_verify', 'sa.03.status'],
      do: 'On the card “Verifying the signal”, pick how to check it.',
      notice: 'The ROUTING tag now reads VERIFIED. The LISTENER tag reads NOT WEARING: nobody had the earpieces in while the routing was checked.',
      why: 'A signal is verified on meters, or on the engineer’s own cue at a low level, never in another person’s ears.',
      target: { control: 's03_card_verify', value: 'a_meters_cue' },
      showMe: false,
    },
    {
      id: 'handle_spike',
      anchor: ['sa.03.card_spike', 'sa.03.alert'],
      do: 'On the card “Unexpected spike in the cue”, pick the response that fits.',
      notice: 'On this card, the FEEDBACK FAULT marker lit. The right response mutes the path before anything else.',
      why: 'The path is muted first. It is unmuted only after the cause is found and the path is verified again.',
      target: { control: 's03_card_spike', value: 'c_mute_verify' },
      showMe: false,
    },
    {
      id: 'audience_case',
      anchor: ['sa.03.card_audience', 'sa.03.audience'],
      do: 'On the card “Audience near the speakers”, pick the response that fits.',
      notice: 'The answer uses several controls together: better coverage first, then distance and moderate levels, with hearing protection offered as well.',
      why: 'Turning the whole system up would make the exposure of the front rows worse.',
      target: { control: 's03_card_audience', value: 'b_layered' },
      showMe: false,
    },
  ],
};
