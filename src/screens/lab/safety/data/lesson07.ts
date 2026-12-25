/**
 * Pro Audio Safety Lab — Lesson 7, "Stability, falling equipment and crushing
 * hazards" (spec §6 Lesson 7). Pure data, zero React.
 *
 * Simulator: the static stability model — an ideal rigid body, vertical
 * gravity only, on a level surface, drawn as a 2D cross-section. Boundary
 * half-width b (m) and combined center-of-mass projection offset x (m):
 * |x| < b inside (in this idealized plane), |x| = b threshold, |x| > b outside
 * (loss of static stability about the edge). The spec's examples: b = 0.4 m
 * with x = 0.1 m inside, x = 0.4 m threshold, x = 0.5 m outside. There is NO
 * positive "safe" state; the tilt formula is omitted (optional in the spec).
 * Conceptual only, NOT an equipment calculator: no stand limits, ballast or
 * wind resistance. Qualitative CONDITIONS (unknown rating, poor footing, wind,
 * impact, height change) force HOLD regardless of the ideal result. The
 * inspection SCENES (approved pairing on firm level ground; case-stacked
 * speaker; obstructed stand leg; unbraked rack; public beside an unstable
 * speaker) end with the RESPONSE key: restrict the area and get a correction.
 * Catching falling gear is never modeled as success.
 */
import type { SafetyLessonDef } from '../labTypes';

export const SAFETY_LESSON_07: SafetyLessonDef = {
  id: 's07_stability',
  num: 7,
  title: 'Stability, falling equipment and crushing hazards',
  purpose:
    'Speakers, stands, racks and stacked cases can tip or fall on people. Something that is standing upright right now is not necessarily stable or approved.',
  points: [
    'A free-standing object stays upright only while its combined center of mass (the balance point of the object and everything on it) stays over its support footprint, the area inside its feet or base. The point on the floor straight below the center of mass is called its projection. Height and extra weight up high make the object easier to tip. Sideways pushes, bumps, wind and soft or sloping ground can move the projection toward the edge.',
    'Use stands, mounts and hardware the maker rates for the load and the configuration, on approved, firm, level surfaces. A weight rating printed on one item does not make an unknown combination an approved one.',
    'Lock caster brakes on racks and carts that are meant to stay put, and secure stored equipment so it cannot roll or slide. Watch for pinch points where heavy items meet.',
    'Secondary retention, such as a safety cable, is used where the maker or a qualified design specifies it. It never replaces the primary attachment.',
    'Never try to catch falling heavy equipment. Clear people away, keep them out, and notify the responsible staff. Do not approach an unstable load to adjust it if that puts you in its path.',
  ],
  figure: {
    caption:
      'A simplified side view (2D cross-section) of an idealized rigid object on a level surface. The support base is drawn as a bar that reaches a distance b (the half-width) on each side of its center; a dot marks the combined center of mass and a vertical line drops from it to the ground at offset x. Distance along the ground is in meters, and the vertical line shows the pull of gravity only. If that line lands outside the base, the object tips over and can fall on anyone beside it.',
    key: [
      'Support base edges (± b, meters)',
      'Combined center of mass (dot)',
      'Vertical projection line (gravity only)',
      'Projection offset x (meters from the base center)',
      'INSIDE / THRESHOLD / OUTSIDE label',
      'Condition tags: UNKNOWN RATING, POOR FOOTING, WIND, IMPACT, HEIGHT CHANGE',
      'HOLD plate (top right)',
      'Restricted area boundary',
      'Model banner: idealized and conceptual, not an equipment calculator',
    ],
  },
  interaction: {
    kind: 'simulator',
    unit: 's07_task',
    intro:
      'This is an idealized model: a rigid object on a level surface, with gravity pulling straight down. Move the center-of-mass projection, change the base half-width, and watch where the projection lands. It is a picture of the idea only. It never predicts a real stand’s limit, how much ballast (extra weight on the base) it needs, or its wind resistance, and INSIDE never means approved. Then look at five inspection scenes and choose a response.',
    controls: [
      { id: 'half_width', label: 'BASE HALF-WIDTH b', range: '0.1–0.8 m', note: 'Half the width of the support base in this cross-section.' },
      { id: 'offset', label: 'OFFSET x', range: '0–0.8 m', note: 'How far the center-of-mass projection sits from the base center.' },
      {
        id: 'condition',
        label: 'CONDITION',
        note: 'Tap key: NONE / UNKNOWN RATING / POOR FOOTING / WIND / IMPACT / HEIGHT CHANGE. Every choice except NONE forces HOLD, whatever the ideal result is.',
      },
      {
        id: 'scene',
        label: 'SCENE',
        note: 'Tap key: MODEL / APPROVED PAIRING / STACKED ON CASE / LEG BLOCKED / UNBRAKED RACK / PUBLIC NEARBY.',
      },
      {
        id: 'response',
        label: 'RESPONSE',
        note: 'Tap key: RESTRICT AREA AND GET CORRECTION / ADJUST IT YOURSELF / KEEP GOING. Open a scene first, then choose.',
      },
    ],
    states: [
      {
        id: 'inside',
        label: 'b = 0.4 m, x = 0.1 m',
        caption:
          'The projection is 0.1 m from center and the edge is 0.4 m from center, so it has 0.3 m to spare: INSIDE the base in this idealized model. That describes the model only, not an approved or stable installation.',
      },
      {
        id: 'threshold',
        label: 'b = 0.4 m, x = 0.4 m',
        caption: 'The projection sits exactly on the edge: THRESHOLD. Any further shift tips it in this model.',
        alert: 'HOLD. The projection is at the edge of the base. Keep people clear.',
      },
      {
        id: 'outside',
        label: 'b = 0.4 m, x = 0.5 m',
        caption: 'The projection is 0.1 m beyond the edge: OUTSIDE. In this model the object tips over that edge and falls.',
        alert: 'Outside the base: the object can no longer stay standing on its own. Clear people away; never try to catch it.',
      },
      {
        id: 'cond_unknown_rating',
        label: 'Unknown rating',
        caption: 'Wherever the projection falls in the model, no one knows whether the stand and mount are rated for this load. The ideal result cannot settle that.',
        alert: 'HOLD. An unknown rating needs the maker’s information or a qualified check before use.',
      },
      {
        id: 'cond_footing',
        label: 'Poor footing',
        caption: 'The model assumes a firm, level surface. Soft ground, a slope or an uneven floor changes the real base in ways the model cannot show.',
        alert: 'HOLD until the surface is approved for the load.',
      },
      {
        id: 'cond_wind',
        label: 'Wind or sideways push',
        caption: 'The model includes gravity only. Wind, a bumped stand or a pulled cable can push the object sideways and tip it, even when the model reads INSIDE.',
        alert: 'HOLD and follow the site plan and the maker’s limits.',
      },
      {
        id: 'cond_height',
        label: 'Raised higher or struck',
        caption: 'Raising the load changes the real forces, and so does an impact. A stand that held at one height is not proven at another.',
        alert: 'HOLD until the change is checked against the maker’s instructions.',
      },
      {
        id: 'scene_approved',
        label: 'Approved stand and speaker',
        caption:
          'A stand and speaker pairing the maker approves, on a firm, level floor, with its legs fully open and clear. Nothing in this scene shows a hazard, so there is nothing to respond to. A real site still needs its own checks.',
      },
      {
        id: 'scene_stacked',
        label: 'Speaker stacked on a road case',
        caption: 'A speaker balanced on top of a road case that was never meant as a stand. No rating covers this combination.',
        alert: 'HOLD. Restrict the area and get it set up on approved support.',
      },
      {
        id: 'scene_leg_blocked',
        label: 'Stand leg blocked',
        caption: 'A case is in the way of one leg. The legs of a stand open together, so none of them opens fully, and the real base is narrower than designed.',
        alert: 'HOLD. Restrict the area and have the stand set up correctly.',
      },
      {
        id: 'scene_rack_unbraked',
        label: 'Rack left unbraked',
        caption: 'A heavy rack on casters, parked on a slight slope with no brakes on.',
        alert: 'HOLD. Keep people out of its path and have the responsible crew secure it.',
      },
      {
        id: 'scene_public',
        label: 'Public beside an unstable speaker',
        caption: 'Audience members are standing next to a speaker on a stand that is leaning.',
        alert: 'HOLD. Move people back, keep the area restricted and notify the responsible staff.',
      },
      {
        id: 'response_restrict',
        label: 'Restrict and get a correction',
        caption: 'The area is restricted and the responsible person is notified. The plate on the drawing reads HOLD · PENDING QUALIFIED CORRECTION until the problem is fixed and the fix is verified.',
      },
      {
        id: 'response_unsafe',
        label: 'Adjust it yourself or keep going',
        caption: 'Approaching a leaning load to straighten it, or carrying on, puts people in its path.',
        alert: 'Stop. Never approach an unstable load or try to catch it. Restrict the area and notify the responsible staff.',
      },
    ],
  },
  checks: [
    {
      id: 's07_q1',
      prompt: 'In the idealized model, the center-of-mass projection is 0.5 m from center and the base half-width is 0.4 m. What does that show?',
      choices: [
        {
          id: 'a_outside',
          text: 'The projection is outside the base: the object tips about the edge',
          why: 'Right. The model shows that once the projection is past the edge of the base, the object can no longer stay standing on its own.',
        },
        {
          id: 'b_fine',
          text: 'It is fine: 0.5 m and 0.4 m are close enough to count as inside the base',
          why: 'Close is not inside. Any offset beyond the edge tips the object in this model.',
        },
        {
          id: 'c_approved',
          text: 'It is approved as long as the object is not moving yet',
          why: 'Standing still for now is not stability, and the model never approves anything.',
        },
      ],
      correctId: 'a_outside',
    },
    {
      id: 's07_q2',
      prompt: 'A speaker on a stand starts to lean near the audience. What do you do?',
      choices: [
        {
          id: 'a_catch',
          text: 'Run over and hold it up until someone brings a sandbag for the stand',
          why: 'Never try to catch or hold falling heavy equipment. You end up in its path.',
        },
        {
          id: 'b_hold_restrict',
          text: 'Move people back, keep the area restricted, and notify the responsible staff',
          why: 'Right. Clear people away and keep the area restricted. Then the responsible staff can correct the problem.',
        },
        {
          id: 'c_watch',
          text: 'Watch it closely and act if the lean gets any worse than it is now',
          why: 'A leaning speaker beside people already means HOLD. Act now.',
        },
      ],
      correctId: 'b_hold_restrict',
    },
    {
      id: 's07_q3',
      prompt: 'A wall mount is offered for a heavy speaker. No one knows its rating or whether it suits the speaker. What do you do?',
      choices: [
        {
          id: 'a_try',
          text: 'Try it with the speaker and see if it holds for a few minutes',
          why: 'If you test an unknown mount with a heavy load overhead, it can fail and drop the load onto someone.',
        },
        {
          id: 'c_safety_cable',
          text: 'Use it with a safety cable added, so the cable takes over if the mount fails',
          why: 'Secondary retention never replaces a rated primary attachment.',
        },
        {
          id: 'b_reject',
          text: 'Do not use it until a qualified person confirms its rating and approval',
          why: 'Right. A mount whose rating is unknown is not used until the rating is confirmed. The ideal model never answers this question.',
        },
      ],
      correctId: 'b_reject',
    },
  ],
  checkUnit: 's07_check',
  takeaway: 'A load that stands upright is not necessarily a stable or approved installation.',
  // Exact live glossary names only (Comp A check 2026-11-29 + cable lab list 2026-08-15); unverified names dropped.
  glossary: [],
  details: [
    {
      title: 'What the model leaves out',
      body: [
        'Real stability depends on the full 3D footprint, moving and dynamic loads, the equipment’s listing (its approval by a safety testing lab) and the maker’s instructions, the surface and the conditions. The model shows one idea in one flat slice.',
        'It is never used to choose a stand, work out ballast or predict wind resistance. Those come from the maker’s instructions and qualified people.',
      ],
    },
    {
      title: 'The rule in the model',
      body: [
        'With half-width b and offset x, both in meters: if |x| is less than b, the projection is inside; if |x| equals b, it is at the threshold; if |x| is greater than b, it is outside and the ideal object tips over that edge.',
      ],
    },
  ],
  tour: [
    {
      id: 't_model',
      anchor: ['sa.07.model', 'sa.07.banner'],
      says: 'A side view of an idealized object on level ground. Its banner says what it is: a concept, not an equipment calculator.',
    },
    {
      id: 't_key',
      anchor: 'sa.07.key',
      says: 'The key names the base edges, the center of mass (the point where the object’s weight balances), the projection line straight down from it, the offset and the condition tags.',
    },
    {
      id: 't_sliders',
      anchor: ['sa.07.half_width', 'sa.07.offset', 'sa.07.readout'],
      says: 'BASE HALF-WIDTH b sets how far the base reaches from its center, in m (meters). OFFSET x moves the center of mass sideways. The PROJECTION readout says INSIDE, THRESHOLD or OUTSIDE.',
    },
    {
      id: 't_condition',
      anchor: ['sa.07.condition', 'sa.07.hold'],
      says: 'CONDITION adds a real-world factor, such as wind or an unknown rating. Any factor shows HOLD, whatever the ideal model says.',
    },
    {
      id: 't_scenes',
      anchor: ['sa.07.scene', 'sa.07.response'],
      says: 'SCENE shows five inspection scenes. RESPONSE is where you choose what happens next in a scene.',
    },
    {
      id: 't_checks',
      anchor: 'sa.07.checks',
      says: 'The quick checks come at the end of the page. Answer each one to finish the lesson.',
    },
  ],
  introduces: ['model', 'banner', 'key', 'half_width', 'offset', 'readout', 'condition', 'hold', 'scene', 'response'],
  walkthrough: [
    {
      id: 'set_inside',
      anchor: ['sa.07.model', 'sa.07.offset', 'sa.07.readout'],
      do: 'Drag the OFFSET x slider to 0.1 m.',
      notice: 'The PROJECTION readout says INSIDE: the projection line lands inside the base.',
      why: 'Inside the base, an ideal object on level ground stays upright. That is not a verdict on a real installation.',
      target: { control: 'state', value: 'inside' },
    },
    {
      id: 'set_threshold',
      anchor: ['sa.07.model', 'sa.07.offset', 'sa.07.readout'],
      do: 'Drag the OFFSET x slider to 0.4 m.',
      notice: 'The projection line lands on the edge of the base, and the PROJECTION readout says THRESHOLD.',
      why: 'At the edge, any extra push tips the object.',
      target: { control: 'state', value: 'threshold' },
    },
    {
      id: 'set_outside',
      anchor: ['sa.07.model', 'sa.07.offset', 'sa.07.readout'],
      do: 'Drag the OFFSET x slider to 0.5 m.',
      notice: 'The PROJECTION readout says OUTSIDE, and a dashed outline shows how the object would tip over that edge.',
      why: 'Once the projection line is past the edge, the ideal object cannot stay upright by itself.',
      target: { control: 'state', value: 'outside' },
    },
    {
      id: 'add_unknown_rating',
      anchor: ['sa.07.model', 'sa.07.condition', 'sa.07.hold'],
      do: 'Drag the OFFSET x slider back to 0.1 m. Then tap CONDITION and pick UNKNOWN RATING.',
      notice: 'STATUS now reads HOLD, and the plate on the drawing reads HOLD · UNKNOWN RATING, although PROJECTION reads INSIDE again.',
      why: 'A rating that nobody knows overrides any result from the ideal model. The real equipment waits for a qualified check.',
      target: { control: 'state', value: 'cond_unknown_rating' },
    },
    {
      id: 'respond_public',
      anchor: ['sa.07.scene', 'sa.07.response', 'sa.07.hold'],
      do: 'Tap SCENE and pick PUBLIC NEARBY. Then tap RESPONSE and pick the response that protects people.',
      notice: 'The plate on the drawing reads HOLD · PENDING QUALIFIED CORRECTION, and RESPONSE reads RESTRICTED.',
      why: 'People are moved clear first. The correction itself comes from the person qualified to make it.',
      target: { control: 'response', value: 'restrict' },
      showMe: false,
    },
  ],
};
