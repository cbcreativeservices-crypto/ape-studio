/**
 * Cable Dressing & Installation Lab — SCENARIO DATA (spec §49).
 *
 * Everything the interaction engine consumes is authored here as data, so new
 * installations can be added without rewriting scenes. Simulated numeric
 * specifications are SCENARIO-SPECIFIC by design (spec §29): each exercise
 * hands the learner "this cable's / this support system's documentation" and
 * tests whether they FOLLOW the supplied spec — the professional behavior —
 * never a universal number. Zero React (house rule).
 */
import type { CiCableClass } from './cableTypes';
import type { CiRouteOption } from '../engine/routeEval';
import type { CiDim } from '../engine/score';
import type { CheckSpec } from '../../foundations/bits';

/* ── M2 — cable-in-scenario identification ────────────────────────────── */
export type CiIdScenario = {
  id: string;
  prompt: string;
  cable: CiCableClass;
  use: 'permanent' | 'temporary';
  pathway: string;
  pathwayOptions: string[];
  keyRisk: string;
  keyRiskOptions: string[];
  doc: string;
};

export const CI_ID_SCENARIOS: CiIdScenario[] = [
  {
    id: 'mic-perm',
    prompt: 'Permanent microphone line from a stage wall plate to the equipment room.',
    cable: 'mic',
    use: 'permanent',
    pathway: 'Building pathway (conduit / tray) rated for the spaces it crosses',
    pathwayOptions: [
      'Building pathway (conduit / tray) rated for the spaces it crosses',
      'Lay it above the ceiling tiles — it\'s low voltage',
      'Across the corridor floor under a mat',
    ],
    keyRisk: 'Low-level signal: a long run can pick up interference, so keep the shield intact',
    keyRiskOptions: [
      'Low-level signal: a long run can pick up interference, so keep the shield intact',
      'Overheating from signal current',
      'None — mic cable has no installation concerns',
    ],
    doc: 'Label both ends using the project\'s naming scheme, and record the run in the cable schedule (the list of every cable).',
  },
  {
    id: 'foh-temp',
    prompt: 'One-night concert: multichannel snake from the stage to front of house.',
    cable: 'snake',
    use: 'temporary',
    pathway: 'Perimeter route with a protected crossing only where unavoidable',
    pathwayOptions: [
      'Perimeter route with a protected crossing only where unavoidable',
      'Straight across the audience aisle — it\'s fastest',
      'Through the ceiling cavity for the night',
    ],
    keyRisk: 'Traffic: feet, carts and doors can crush or snag it all night',
    keyRiskOptions: [
      'Traffic: feet, carts and doors can crush or snag it all night',
      'Only the interference from the moving lights',
      'Bend radius — snakes cannot turn corners',
    ],
    doc: 'Tag both ends (stage / FOH) so that strike (the teardown) and troubleshooting go fast.',
  },
  {
    id: 'dante-perm',
    prompt: 'Permanent Dante audio-network run from a DSP rack to a stage box location.',
    cable: 'network',
    use: 'permanent',
    pathway: 'Telecom pathway (tray / J-hooks / conduit) per the project design',
    pathwayOptions: [
      'Telecom pathway (tray / J-hooks / conduit) per the project design',
      'Tie-wrapped along the sprinkler pipe — it goes the right way',
      'Loose on top of the HVAC duct',
    ],
    keyRisk: 'Crushing or pulling too hard deforms the wire pairs and weakens the link',
    keyRiskOptions: [
      'Crushing or pulling too hard deforms the wire pairs and weakens the link',
      'It might get too loud',
      'Nothing — data cable is indestructible',
    ],
    doc: 'Label both ends using the project\'s naming scheme, and record the port and the pathway.',
  },
];

/* ── M3 — route planning (evaluated options) ───────────────────────────── */
export type CiRouteScenario = {
  id: string;
  title: string;
  brief: string;
  cable: CiCableClass;
  options: CiRouteOption[];
};

export const CI_ROUTE_SCENARIOS: CiRouteScenario[] = [
  {
    id: 'stage-to-rack',
    title: 'Stage input box → control-room rack',
    brief:
      'A permanent balanced audio multipair from the stage input panel to the control-room rack. Three candidate routes — judge each one over the whole life of the cable, not just the day it is pulled in.',
    cable: 'multipair',
    options: [
      {
        // Wiring grade R3-CI-04 (2026-10-21): this was named "Shortest" at
        // relLength 1, but it is drawn as the LONGEST pull (402 units against
        // 260 for the tray and 232 for the floor — RouteScene ROUTE_SEGS). It
        // is named for what it is and its length matches the drawing; the
        // hallway floor is the real shortest, so it carries the
        // "shortest is not best" flag. The tray route stays the best answer.
        id: 'mech-shortcut',
        name: 'Through the mechanical bay',
        path: 'Up behind the stage wall, across the HVAC/mechanical bay, and down into the rack wall.',
        relLength: 1.7,
        flags: [
          { ruleId: 'plan-defined-pathways', dim: 'routing', cost: 0.3, note: 'Not a pathway built for cable — it borrows another space, and it is the longest pull of the three.' },
          { ruleId: 'mech-edges', dim: 'protection', cost: 0.45, note: 'Passes moving equipment and sheet-metal edges — the cable could easily be damaged there.' },
          { ruleId: 'plan-service-access', dim: 'serviceability', cost: 0.4, note: 'The mechanical bay is another trade\'s space — you may not be able to get back in to service the cable.' },
          { ruleId: 'emi-parallel-exposure', dim: 'signal', cost: 0.3, note: 'Runs beside motor loads for most of its length.' },
        ],
      },
      {
        id: 'tray-route',
        name: 'Cable tray via the corridor ceiling',
        path: 'Up to the corridor tray, along the accessible ceiling, down the riser sleeve (a lined opening for cable) into the rack.',
        relLength: 1.1,
        flags: [
          { ruleId: 'plan-defined-pathways', dim: 'routing', cost: 0.4, positive: true, note: 'Uses the pathway built for exactly this — supported, documented, expandable.' },
          { ruleId: 'plan-service-access', dim: 'serviceability', cost: 0.4, positive: true, note: 'Every foot is reachable from the corridor — future service is easy.' },
          { ruleId: 'plan-capacity', dim: 'routing', cost: 0.1, note: 'Tray has room today — record the new fill (how much of its space the cables now take up).' },
        ],
      },
      {
        id: 'floor-shortcut',
        name: 'Across the hallway floor',
        path: 'Out the stage door, across the public hallway under a protector, into the control-room door.',
        relLength: 1,
        flags: [
          { ruleId: 'floor-walkways', dim: 'safety', cost: 0.7, note: 'A PERMANENT run across a public walking route — protector or not, this is wrong.' },
          { ruleId: 'wall-doorway', dim: 'protection', cost: 0.5, note: 'Two active doorways will pinch it again and again.' },
          { ruleId: 'floor-ramp-not-magic', dim: 'safety', cost: 0.3, note: 'A protector does not make a permanent public crossing acceptable.' },
          { ruleId: 'plan-shortest-not-best', dim: 'routing', cost: 0.1, note: 'It is the shortest run — but that is its ONLY advantage.' },
        ],
      },
    ],
  },
  {
    id: 'amp-to-cluster',
    title: 'Amp room → loudspeaker cluster',
    brief:
      'Loudspeaker feeds from the amplifier rack to a flown (hung overhead) center cluster. Consider the space each route crosses — and who must reach the cable later.',
    cable: 'speaker',
    options: [
      {
        id: 'catwalk',
        name: 'Riser + catwalk with J-hook run',
        path: 'Riser sleeve to the catwalk level, J-hook run along the catwalk, drop to the cluster point.',
        // R5-CI-02: drawn 377 units (pathLen, to the top box's input)
        // against over-grid's 290 → ×1.3; it used to stop on the fly frame
        // at ×1.25 while the card said ×1.3
        relLength: 1.3,
        flags: [
          { ruleId: 'sup-purpose-built', dim: 'routing', cost: 0.4, positive: true, note: 'Purpose-installed supports the whole way, anchored to structure.' },
          { ruleId: 'plan-service-access', dim: 'serviceability', cost: 0.4, positive: true, note: 'Catwalk access means the run can be serviced without a lift.' },
          { ruleId: 'fire-riser-spaces', dim: 'safety', cost: 0.1, note: 'This run uses a riser (a shaft between floors): verify the cable rating and how the sleeve opening is sealed.' },
        ],
      },
      {
        id: 'over-grid',
        name: 'Shortest — draped over the ceiling grid',
        path: 'Straight across the ceiling cavity, resting on grid members and tiles to the cluster point.',
        relLength: 1,
        flags: [
          { ruleId: 'sup-no-ceiling-tile', dim: 'safety', cost: 0.7, note: 'Rests on the tiles and grid — they finish the ceiling and must not carry cable weight.' },
          { ruleId: 'ceil-span-sag', dim: 'routing', cost: 0.5, note: 'Long unsupported spans sag into lights and tiles.' },
          { ruleId: 'ceil-maintain-access', dim: 'serviceability', cost: 0.4, note: 'Your cable is now in the way every time someone lifts a tile.' },
        ],
      },
      {
        id: 'duct-ride',
        name: 'Along the main supply duct',
        path: 'Tie the feeds along the big HVAC duct that happens to head toward the cluster.',
        // drawn 355.5 units against over-grid's 295 → ×1.2 (R4-CI-06)
        relLength: 1.2,
        flags: [
          { ruleId: 'sup-purpose-built', dim: 'safety', cost: 0.6, note: 'The duct is another system — not a cable support.' },
          { ruleId: 'ceil-maintain-access', dim: 'serviceability', cost: 0.3, note: 'Duct service now requires cutting your feeds free.' },
        ],
      },
    ],
  },
];

/* ── M4 — mechanical exercises (scenario-specific simulated specs) ─────── */
export type CiBendExercise = {
  id: string;
  cable: CiCableClass;
  cableName: string;
  /** SIMULATED manufacturer line shown to the learner before the exercise. */
  specText: string;
  /** Installed min bend radius in "cable diameters" for the sim geometry. */
  minRadiusDia: number;
  note?: string;
};

/** Different cables bend differently — each exercise supplies ITS cable's
 *  simulated spec (never one universal ratio; spec §29). */
export const CI_BEND_EXERCISES: CiBendExercise[] = [
  { id: 'bend-mic', cable: 'mic', cableName: 'Copper audio (mic) cable', specText: 'SIMULATED SPEC — flexible audio cable, installed bend radius: ≥ 6× cable diameter.', minRadiusDia: 6 },
  { id: 'bend-utp', cable: 'network', cableName: 'Twisted-pair data cable', specText: 'SIMULATED SPEC — 4-pair data cable, installed bend radius: ≥ 4× cable diameter (pull-in: larger).', minRadiusDia: 4, note: 'While this cable is being pulled in, its minimum bend radius is larger. This exercise uses the INSTALLED limit.' },
  { id: 'bend-coax', cable: 'coax', cableName: 'Coaxial cable', specText: 'SIMULATED SPEC — flexible coax, installed bend radius: ≥ 10× cable diameter. Kinks are permanent damage.', minRadiusDia: 10 },
  { id: 'bend-fiber', cable: 'fiber', cableName: 'Fiber-optic cable', specText: 'SIMULATED SPEC — indoor fiber, installed bend radius: ≥ 15× cable diameter; pull by the strength members, never by the glass.', minRadiusDia: 15 },
];

export const CI_PULL_SPEC = {
  specText: 'SIMULATED SPEC — this cable\'s maximum pulling tension: 100 units, smooth pull only.',
  maxTension: 100,
  events: [
    { id: 'smooth', label: 'Steady smooth pull', tension: 55, ok: true, note: 'Within spec — steady force, cable moving.' },
    { id: 'snag', label: 'Pull harder through the snag', tension: 140, ok: false, ruleId: 'mech-pull-tension', note: 'Forcing a snag spikes tension past spec — stop and clear it instead.' },
    { id: 'corner', label: 'Hard yank around the corner', tension: 120, ok: false, ruleId: 'mech-bend-radius', note: 'Pulling hard around a tight corner crushes the side of the cable against the bend (sidewall pressure).' },
    { id: 'connector', label: 'Pull it through by the connector', tension: 80, ok: false, ruleId: 'mech-no-connector-pull', note: 'Even a force within spec is wrong when it pulls on the termination (where the cable meets the connector).' },
  ],
} as const;

export const CI_RESTRAINT_ZONES = {
  /** Slider 0..1 → zone; deformation begins past `secureMax`. */
  looseMax: 0.3,
  secureMax: 0.7,
  notes: {
    loose: 'Loose — the bundle isn\'t supported or organized yet.',
    secure: 'Secure — held, organized and still round. This is what you want.',
    excessive: 'Excessive — the bundle is deforming. The restraint is now damaging the cable.',
  },
} as const;

/* ── M5 — supports & pathways sort ─────────────────────────────────────── */
export type CiSupportItem = {
  id: string;
  name: string;
  ok: boolean;
  roles?: ('support' | 'pathway' | 'protection' | 'management')[];
  why: string;
  ruleId: string;
};

export const CI_SUPPORT_ITEMS: CiSupportItem[] = [
  { id: 'jhook', name: 'J-hook', ok: true, roles: ['support'], why: 'Purpose-built cable support, anchored to structure and spaced the way its manufacturer specifies.', ruleId: 'sup-spacing-mfr' },
  { id: 'tray', name: 'Cable tray', ok: true, roles: ['support', 'pathway', 'protection'], why: 'Carries weight, defines the route, and gives some protection — but never fill it past its limit.', ruleId: 'plan-capacity' },
  { id: 'ladder', name: 'Ladder rack', ok: true, roles: ['support', 'pathway'], why: 'Heavy-duty open pathway, common above racks.', ruleId: 'sup-purpose-built' },
  { id: 'basket', name: 'Wire basket', ok: true, roles: ['support', 'pathway'], why: 'Supports cable along its whole length and makes it easy to add more — stay within its fill limit.', ruleId: 'plan-capacity' },
  { id: 'conduit', name: 'Conduit (for this system)', ok: true, roles: ['pathway', 'protection'], why: 'Defined, protected route — follow the applicable rules for fill and bends.', ruleId: 'plan-defined-pathways' },
  { id: 'raceway', name: 'Surface raceway', ok: true, roles: ['pathway', 'protection', 'management'], why: 'A pathway for finished rooms, with fittings wherever it turns or joins.', ruleId: 'wall-raceway-fill-transitions' },
  { id: 'underfloor', name: 'Underfloor pathway', ok: true, roles: ['pathway', 'protection'], why: 'Defined floor route — capacity and access planned in.', ruleId: 'plan-defined-pathways' },
  { id: 'vmgr', name: 'Vertical manager', ok: true, roles: ['management'], why: 'Organizes rack cable for service — it keeps cable tidy but does not carry its weight.', ruleId: 'sup-roles' },
  { id: 'hmgr', name: 'Horizontal manager', ok: true, roles: ['management'], why: 'Keeps cable organized at the patch field, one rack unit (RU) at a time.', ruleId: 'sup-roles' },
  { id: 'strap', name: 'Approved strap / saddle', ok: true, roles: ['support'], why: 'Listed support hardware — it grips over a wide area, so it does not crush the cable.', ruleId: 'mech-restraint-tension' },
  { id: 'protector', name: 'Floor cable protector', ok: true, roles: ['protection'], why: 'Protects a crossing ONLY IF IT IS RATED FOR THE ACTUAL LOADS — route rules still apply.', ruleId: 'floor-ramp-not-magic' },
  { id: 'plumbing', name: 'Plumbing pipe', ok: false, why: 'Another trade\'s system — never a cable support.', ruleId: 'sup-purpose-built' },
  { id: 'foreign-conduit', name: 'Another system\'s conduit', ok: false, why: 'Belongs to a different system — not yours to load or enter.', ruleId: 'sup-purpose-built' },
  { id: 'tile', name: 'Ceiling tile', ok: false, why: 'A finish surface — cable may not rest on it.', ruleId: 'sup-no-ceiling-tile' },
  { id: 'grid', name: 'Ceiling grid member / support wire', ok: false, why: 'Holds the ceiling up — not your cable.', ruleId: 'sup-no-ceiling-tile' },
  { id: 'sprinkler', name: 'Sprinkler pipe', ok: false, why: 'Life-safety system — loading it is a serious violation.', ruleId: 'sup-purpose-built' },
  { id: 'hanger', name: 'Unrelated hanger / loose hardware', ok: false, why: 'Unrated, unknown anchor — not a listed support.', ruleId: 'sup-purpose-built' },
];

export const CI_SUPPORT_SPACING_SPEC =
  'SIMULATED SUPPORT SYSTEM SPEC — this J-hook system, at this load: place supports no more than 4 span units apart, with a sag of no more than ½ unit. (Real spacing comes from the support manufacturer and the applicable standard.)';

/* ── M6 — rack ─────────────────────────────────────────────────────────── */
export type CiRackIssue = { id: string; mistakeId: string; label: string; /** rear-view zone 0..1 y */ zone: number };

/** Phase A bad rack — 14 findable issues (require 10). */
export const CI_RACK_ISSUES: CiRackIssue[] = [
  { id: 'ri-1', mistakeId: 'power-signal-mess', label: 'Power + mic lines twisted through each other', zone: 0.16 },
  { id: 'ri-2', mistakeId: 'connector-strain', label: 'XLR loom hanging its full weight on the DSP jacks', zone: 0.3 },
  { id: 'ri-3', mistakeId: 'slack-pile', label: 'A hank of excess Cat6 wound tight and stuffed into the open bay', zone: 0.4 },
  { id: 'ri-4', mistakeId: 'unlabeled', label: 'Designation (label) strip left blank — no port is identified', zone: 0.1 },
  { id: 'ri-5', mistakeId: 'blocked-access', label: 'Amp rear blocked by a taut bundle', zone: 0.62 },
  { id: 'ri-6', mistakeId: 'blocked-vent', label: 'Speaker lines strapped straight across the amp\'s fan exhaust', zone: 0.7 },
  { id: 'ri-7', mistakeId: 'crushed-by-tie', label: 'Zip ties cinched until the loom pinches to an hourglass', zone: 0.48 },
  { id: 'ri-8', mistakeId: 'sharp-bend', label: 'Cat6 hairpinned 180° around the rail edge', zone: 0.22 },
  { id: 'ri-9', mistakeId: 'bad-rack-entry', label: 'Trunk forced through a raw cut-out — no grommet, creased at the edge', zone: 0.04 },
  { id: 'ri-10', mistakeId: 'connector-strain', label: 'Power connectors levered sideways by the bundle', zone: 0.82 },
  { id: 'ri-11', mistakeId: 'hidden-loop', label: 'Service loops zip-tied to the rail beside the amp — no hand fits', zone: 0.55 },
  { id: 'ri-12', mistakeId: 'slack-none', label: 'Interface lines bowstring-tight — zero slack', zone: 0.35 },
  { id: 'ri-13', mistakeId: 'label-mismatch', label: 'The two labels that exist disagree with each other', zone: 0.12 },
  { id: 'ri-14', mistakeId: 'power-signal-mess', label: 'AC feeds twisted with the amp\'s analog line below the PDU (power distribution unit)', zone: 0.88 },
];

export const CI_RACK_GROUPS: { id: string; name: string; tintKey: 'power' | 'analog' | 'network' | 'speaker' | 'control' | 'fiber'; zoneId: string }[] = [
  { id: 'g-ac', name: 'AC power', tintKey: 'power', zoneId: 'z-right' },
  { id: 'g-analog', name: 'Analog audio', tintKey: 'analog', zoneId: 'z-left' },
  { id: 'g-net', name: 'Network', tintKey: 'network', zoneId: 'z-left' },
  { id: 'g-spk', name: 'Loudspeaker out', tintKey: 'speaker', zoneId: 'z-right' },
  { id: 'g-ctl', name: 'Control', tintKey: 'control', zoneId: 'z-left' },
  { id: 'g-fib', name: 'Fiber', tintKey: 'fiber', zoneId: 'z-left' },
];

export const CI_RACK_ZONES: { id: string; name: string; note: string }[] = [
  { id: 'z-left', name: 'Left vertical manager', note: 'Signal-class side in this project\'s plan.' },
  { id: 'z-right', name: 'Right vertical manager', note: 'Power + high-current side in this project\'s plan.' },
  { id: 'z-entry', name: 'Top cable entry', note: 'Protected entry with strain relief.' },
  { id: 'z-hmgr', name: 'Horizontal manager', note: 'Patch-field organization row.' },
];

export const CI_RACK_PLAN_NOTE =
  'THIS PROJECT\'S PLAN — signal classes are dressed into the left manager, AC power and speaker outputs into the right. What matters is that a plan exists, the classes stay separated, and the dressing follows the plan (which side each class uses changes from project to project).';

/* ── M7 — walls ────────────────────────────────────────────────────────── */
export const CI_WALL_TYPES: { id: string; label: string; correctAction: string; actions: string[]; ruleId: string }[] = [
  {
    id: 'w-ordinary',
    label: 'Ordinary non-rated partition (verified from drawings)',
    correctAction: 'Fit a sleeve or bushing in the opening, then route through',
    actions: ['Fit a sleeve or bushing in the opening, then route through', 'Treat it as rated anyway and stop work', 'No opening treatment needed — bare drywall hole is fine'],
    ruleId: 'wall-bushings',
  },
  {
    id: 'w-rated',
    label: 'Fire-resistance-rated assembly (marked on plans)',
    correctAction: 'Use the listed penetration/firestop system for this assembly',
    actions: ['Use the listed penetration/firestop system for this assembly', 'Any fire caulk from the truck', 'Drill it now, seal it later with the final fixes'],
    ruleId: 'fire-system-not-sealant',
  },
  {
    id: 'w-unknown',
    label: 'Unknown — the drawing doesn\'t say',
    correctAction: 'Verify the assembly before penetrating',
    actions: ['Verify the assembly before penetrating', 'Drill first — find out later', 'Assume non-rated; most walls are'],
    ruleId: 'wall-verify-assembly',
  },
];

/* ── M8 — ceiling ──────────────────────────────────────────────────────── */
export type CiCeilingDefect = { id: string; mistakeId: string; label: string; x: number; y: number };

/** Find-the-problems positions on the ceiling cutaway (viewBox 0..100). */
export const CI_CEILING_DEFECTS: CiCeilingDefect[] = [
  { id: 'cd-1', mistakeId: 'on-ceiling-tile', label: 'Audio pair lying across the tiles', x: 16.7, y: 73.2 },
  { id: 'cd-2', mistakeId: 'foreign-support', label: 'Audio pair draped over the sprinkler main', x: 44.4, y: 36.4 },
  { id: 'cd-3', mistakeId: 'unsupported-span', label: 'Long span with no support, sagging', x: 66.7, y: 71.4 },
  { id: 'cd-4', mistakeId: 'foreign-support', label: 'Cable resting on the light fixture housing', x: 30.6, y: 70 },
  { id: 'cd-5', mistakeId: 'sharp-bend', label: 'Hard 90° fold where the run turns', x: 76.1, y: 28.2 },
  { id: 'cd-6', mistakeId: 'overfilled-pathway', label: 'Undersized J-hook stuffed past its capacity — runs spilling off', x: 54.7, y: 29.5 },
  { id: 'cd-7', mistakeId: 'unverified-wall', label: 'Runs forced through a ragged, unsleeved hole — wall rating unknown', x: 94.2, y: 47.9 },
  { id: 'cd-8', mistakeId: 'hidden-loop', label: 'Service loop coiled on top of the insulated duct — unreachable', x: 12.2, y: 33 },
];

export const CI_CEILING_INSTALL_STEPS = [
  'Pick the pathway/support for the run',
  'Place supports to the given system spec',
  'Route the bundle through them',
  'Keep bends gentle and stay clear of other systems',
  'Enter the destination properly',
] as const;

/* ── M9 — floor & events (route options per environment) ───────────────── */
export const CI_FLOOR_SCENARIOS: CiRouteScenario[] = [
  {
    id: 'foh-run',
    title: 'Stage → FOH for tonight\'s show',
    brief: 'Temporary snake run to front of house, audience in the room. Egress (exit route) and accessibility rules still apply tonight.',
    cable: 'snake',
    options: [
      {
        id: 'aisle',
        name: 'Straight down the center aisle under a ramp',
        path: 'Shortest: down the main aisle with a cable protector the whole way.',
        relLength: 1,
        flags: [
          { ruleId: 'floor-walkways', dim: 'safety', cost: 0.55, note: 'The main aisle is the audience\'s walking and exit (egress) route.' },
          { ruleId: 'floor-ramp-not-magic', dim: 'safety', cost: 0.35, note: 'A ramp doesn\'t cancel the rules for an exit (egress) route or an accessible route — and it must also suit the traffic there.' },
        ],
      },
      {
        id: 'perimeter',
        name: 'Perimeter wall route with one protected door crossing',
        path: 'Along the side wall, with one short protected crossing at a service door that is not an exit.',
        relLength: 1.5,
        flags: [
          { ruleId: 'floor-stage-craft', dim: 'safety', cost: 0.4, positive: true, note: 'Out of every walking lane; one deliberate, protected crossing.' },
          { ruleId: 'floor-ramp-not-magic', dim: 'protection', cost: 0.2, positive: true, note: 'The protector is sized to the actual traffic there.' },
        ],
      },
      {
        id: 'overhead',
        name: 'Temporary overhead hop on rated truss points',
        path: 'Up and over the doorway span on the venue\'s rated rigging points.',
        relLength: 1.3,
        flags: [
          { ruleId: 'sup-purpose-built', dim: 'routing', cost: 0.3, positive: true, note: 'Off the floor entirely — using points intended for load.' },
          { ruleId: 'plan-service-access', dim: 'serviceability', cost: 0.15, note: 'Needs the venue\'s rigging approval and a plan for strike (the teardown).' },
        ],
      },
    ],
  },
  {
    id: 'backstage',
    title: 'Backstage power + signal to monitor world (the monitor mixer area)',
    brief: 'The feeder (heavy power cable) and the signal lines must cross the load-in path, where cases and forklifts roll all night.',
    cable: 'extension',
    options: [
      {
        id: 'loadin-bare',
        name: 'Across the load-in path under a doormat',
        path: 'Straight across the roll path, a rubber mat thrown over it.',
        relLength: 1,
        flags: [
          { ruleId: 'floor-ramp-not-magic', dim: 'safety', cost: 0.6, note: 'Cases and forklifts will roll right over it — a mat is not load-rated protection.' },
          { ruleId: 'floor-ramp-not-magic', dim: 'protection', cost: 0.4, note: 'Protection must match the actual loads (vehicle-rated where vehicles roll).' },
        ],
      },
      {
        id: 'loadin-rated',
        name: 'Vehicle-rated protector at a marked crossing',
        path: 'One crossing with a vehicle-rated protector, marked in high-visibility colors and clear of the door swing.',
        relLength: 1.1,
        flags: [
          { ruleId: 'floor-ramp-not-magic', dim: 'safety', cost: 0.45, positive: true, note: 'Protector suits the real loads; the crossing is deliberate and visible.' },
          { ruleId: 'floor-stage-craft', dim: 'protection', cost: 0.2, positive: true, note: 'Clear of the door swing and pinch points.' },
        ],
      },
      {
        id: 'perimeter-long',
        name: 'Long perimeter route behind the cases',
        path: 'Around the edge of the room, behind the stacked road cases and past the hinge side of the door.',
        relLength: 1.7,
        flags: [
          { ruleId: 'mech-edges', dim: 'protection', cost: 0.35, note: 'Cases get restacked all night — the "safe" wall is a crush zone here.' },
          { ruleId: 'floor-stage-craft', dim: 'routing', cost: 0.2, note: 'Longer isn\'t safer when the perimeter is active work space.' },
          { ruleId: 'floor-ramp-not-magic', dim: 'safety', cost: 0.2, note: 'It still crosses the load-in lane — at the dock mouth, bare, where the forklift turns.' },
        ],
      },
    ],
  },
];

export const CI_OVERUNDER_STEPS = [
  'First loop: natural lay — let the cable curl the way it wants.',
  'Second loop: reverse — roll your wrist so the cable passes under the loop.',
  'Alternate over… under… over… under to the end.',
  'Secure the coil; it now pays out straight, without twist.',
] as const;

/* ── M10 — EMI crossing choice ─────────────────────────────────────────── */
export const CI_EMI_CHOICES: { id: string; label: string; ok: boolean; note: string; ruleId: string }[] = [
  { id: 'parallel-close', label: 'Long close parallel run with the feeder', ok: false, note: 'The longest shared length at the smallest distance — the worst case for noise pickup.', ruleId: 'emi-parallel-exposure' },
  { id: 'separated', label: 'Same direction, greater separation', ok: true, note: 'Distance buys margin — exposure drops fast as separation grows.', ruleId: 'emi-no-universal-distance' },
  { id: 'perpendicular', label: 'Cross near perpendicular', ok: true, note: 'Crossing near a right angle keeps the shared length short — good engineering practice, not a code rule.', ruleId: 'emi-parallel-exposure' },
  { id: 'other-pathway', label: 'Move to the separate signal pathway', ok: true, note: 'Giving signal its own pathway is the cleanest way to keep it away from power.', ruleId: 'plan-defined-pathways' },
];

/* ── M11 — spaces & penetration flow ───────────────────────────────────── */
export const CI_FIRE_SPACES: { id: string; label: string; isPlenum?: boolean; question: string; correctIdx: number; options: string[]; reveal: string; ruleId: string; why: Record<number, string> }[] = [
  {
    id: 'fs-cavity',
    label: 'Ceiling cavity — return air runs in a duct (the cavity is not the air path)',
    question: 'What is this space, for cable purposes?',
    options: ['A ceiling cavity — not automatically a plenum; verify how air is handled', 'A plenum — every ceiling cavity is one', 'Nothing special — ratings never apply above ceilings'],
    correctIdx: 0,
    why: {
      1: 'Some cavities carry the air in ducts, not through the open space. The label on this space says which.',
      2: 'Cable ratings do apply in ceilings that handle air. Find out how the air moves first.',
    },
    reveal: 'Some ceiling cavities carry environmental air (the building\'s moving air) and some do not — it depends on the building design. Find out before you select cable.',
    ruleId: 'fire-plenum-not-assumed',
  },
  {
    id: 'fs-plenum',
    label: 'Ceiling cavity — return air crosses the open cavity (the cavity is the air path)',
    question: 'What does this space change?',
    options: ['Which cables and materials the adopted code allows', 'Only the cable color', 'Nothing, if the cable is "low voltage"'],
    correctIdx: 0,
    why: {
      1: 'Color identifies a cable. Look at what an open-return air path changes.',
      2: '“Low voltage” cable still needs a rating for the space it runs in.',
    },
    reveal: 'Air-handling spaces have rules about what may be installed in them. Where the NEC (the U.S. electrical code) is adopted, cable exposed in a space used for environmental air must be plenum-listed — CMP for communications cable, CL2P / CL3P for Class 2 / 3 audio and control — or run in a raceway suited to the space, and other materials there are limited too. Confirm with the project documents and the AHJ (the official or office that approves the work). That\'s why the identification step comes first.',
    ruleId: 'fire-plenum-not-assumed',
  },
  {
    id: 'fs-riser',
    label: 'Stacked riser — floor to floor through firestopped slab sleeves',
    question: 'What does running cable up this shaft call for?',
    options: ['Riser rules: riser-rated cable and a sealed floor opening', 'Just pull it — vertical runs are unregulated', 'Fill the sleeve with any sealant afterwards'],
    correctIdx: 0,
    why: {
      1: 'A riser joins floors, and fire and smoke can climb it. Rules apply.',
      2: 'The floor opening needs a tested system, not just any sealant.',
    },
    reveal: 'Vertical spaces can carry fire between floors — so both the cable rating and the way each opening is sealed matter. And the whole route counts: on the way to the riser this run crosses the open-return cavity and passes through two rated walls, so the cable’s listing must suit every space it passes, and every penetration must be treated.',
    ruleId: 'fire-riser-spaces',
  },
];

/* ── M12 — labeling & documentation ────────────────────────────────────── */
export const CI_LABEL_SCHEME_NOTE =
  'TRAINING EXAMPLE NAMING SCHEME — real projects define their own convention, but every label must be unique, consistent and readable, and must match the records.';

export type CiScheduleRow = { cableId: string; source: string; destination: string; type: string; pathway: string; note?: string };

export const CI_CABLE_SCHEDULE: CiScheduleRow[] = [
  { cableId: 'A-010', source: 'STG-A-IN10', destination: 'R1-PP2-10', type: 'Balanced audio', pathway: 'Tray T1 → riser' },
  { cableId: 'A-011', source: 'STG-A-IN11', destination: 'R1-PP2-11', type: 'Balanced audio', pathway: 'Tray T1 → riser' },
  { cableId: 'A-012', source: 'STG-A-IN12', destination: 'R1-PP2-12', type: 'Balanced audio', pathway: 'Tray T1 → riser', note: 'Service loop at pull box PB-3' },
  { cableId: 'N-004', source: 'R1-SW1-04', destination: 'STG-NET-A', type: 'Network (audio transport)', pathway: 'Tray T1 → riser' },
];

export const CI_TRACE_TARGET = 'A-012';

/* ── M12b — service loops slider ───────────────────────────────────────── */
export const CI_SLACK_SCENARIO = {
  brief: 'Rack-end service slack for the multipair at R1. SIMULATED PROJECT NOTE — this project stores one accessible service loop per multipair at the rack, sized to allow one full re-termination.',
  /** slider 0..1 zones */
  tooLittleMax: 0.25,
  goodMax: 0.65,
  notes: {
    little: 'Too little — one damaged termination means pulling a new cable.',
    good: 'Intentional — enough accessible slack to re-terminate, dressed out of the way.',
    much: 'Excessive — an unmanaged pile that blocks the pathway and hides problems.',
  },
} as const;

/* ── M13 — final inspection pool (25; scene draws 15–18) ───────────────── */
export type CiInspectionDefect = {
  id: string;
  mistakeId: string;
  label: string;
  /** capstone scene zone: 0 stage · 1 floor · 2 wall/door · 3 rack · 4 ceiling/tray · 5 equip room */
  zone: 0 | 1 | 2 | 3 | 4 | 5;
  x: number;
  y: number;
};

export const CI_INSPECTION_POOL: CiInspectionDefect[] = [
  { id: 'ins-1', mistakeId: 'sharp-bend', label: 'Mic line folded hard behind the stage box', zone: 0, x: 12, y: 78 },
  { id: 'ins-2', mistakeId: 'crushed-by-tie', label: 'Snake squeezed oval by a tight tie at the stage edge', zone: 0, x: 22, y: 84 },
  { id: 'ins-3', mistakeId: 'connector-strain', label: 'Stage-box fan-out hanging on its XLRs', zone: 0, x: 8, y: 70 },
  // ins-4 sits ON the bare stretch of the analog run, past the ramp's end
  // (R4-CI-01: the aisle crossing itself IS in a rated ramp, x 128–172;
  // the run then lies bare on the audience floor x 172–210 at y 226.4)
  { id: 'ins-4', mistakeId: 'bad-floor-crossing', label: 'Snake lying bare on the audience walkway past the ramp', zone: 1, x: 51.4, y: 94.3 },
  { id: 'ins-5', mistakeId: 'traffic-exposure', label: 'Feeder under a doormat in the roll path', zone: 1, x: 58, y: 90 },
  { id: 'ins-6', mistakeId: 'slack-pile', label: 'A spaghetti pile of "spare" cable at stage right', zone: 0, x: 30, y: 80 },
  // ins-7 / ins-10 sit ON their items (wiring grade 2026-10-21): the door's
  // threshold (opening x 253–260, y 192–228 of the 360 × 240 facility), and
  // the rated wall where the network run passes through it (x 254–259, y ≈ 101)
  { id: 'ins-7', mistakeId: 'door-pinch', label: 'Line pinched under the equipment-room door', zone: 2, x: 71.7, y: 92 },
  { id: 'ins-8', mistakeId: 'cord-as-permanent', label: 'Extension cord stapled along the baseboard as a permanent feed', zone: 2, x: 74, y: 78 },
  { id: 'ins-9', mistakeId: 'unverified-wall', label: 'Fresh unlabeled hole through the corridor wall', zone: 2, x: 70, y: 55 },
  { id: 'ins-10', mistakeId: 'bad-penetration', label: 'Rated-wall sleeve left open around the bundle', zone: 2, x: 71.3, y: 42 },
  // ins-11 sits ON the run up the wall (x 218–220.6, y 186–218 of the
  // facility), where the AC cord rides tight against the mic line — at y 192,
  // high enough to stay clear of ins-5's marker at (208.8, 216) (R4-CI-05)
  { id: 'ins-11', mistakeId: 'power-signal-mess', label: 'AC and mic lines share one tight bundle up the wall', zone: 2, x: 60.6, y: 80 },
  { id: 'ins-12', mistakeId: 'blocked-vent', label: "Loom dressed across the amp's rear exhaust", zone: 3, x: 88, y: 66 },
  { id: 'ins-13', mistakeId: 'blocked-access', label: 'DSP rear unreachable behind a taut trunk', zone: 3, x: 92, y: 58 },
  { id: 'ins-14', mistakeId: 'unlabeled', label: 'Patch field with zero labels', zone: 3, x: 86, y: 50 },
  { id: 'ins-15', mistakeId: 'label-mismatch', label: 'Cable labeled A-07 at one end, A-17 at the other', zone: 3, x: 90, y: 44 },
  { id: 'ins-16', mistakeId: 'undocumented', label: 'Schedule says PP2-09 — the wall says PP2-12', zone: 3, x: 84, y: 38 },
  { id: 'ins-17', mistakeId: 'slack-none', label: 'Interface lines bowstring-tight, zero slack', zone: 3, x: 94, y: 52 },
  { id: 'ins-18', mistakeId: 'on-ceiling-tile', label: 'Data bundle lying on the tiles', zone: 4, x: 34, y: 22 },
  { id: 'ins-19', mistakeId: 'foreign-support', label: 'Audio run tied to the sprinkler main', zone: 4, x: 48, y: 16 },
  { id: 'ins-20', mistakeId: 'unsupported-span', label: 'Sagging span between tray and wall', zone: 4, x: 60, y: 20 },
  { id: 'ins-21', mistakeId: 'overfilled-pathway', label: 'Tray heaped past its side rails', zone: 4, x: 52, y: 10 },
  { id: 'ins-22', mistakeId: 'wrong-space-cable', label: 'Ordinary-jacket cable in the air-handling space', zone: 4, x: 40, y: 12 },
  { id: 'ins-23', mistakeId: 'jacket-damage', label: 'Jacket sliced where it crosses a strut edge', zone: 4, x: 68, y: 18 },
  { id: 'ins-24', mistakeId: 'bad-rack-entry', label: 'Trunk dives over the rack\'s raw top edge', zone: 3, x: 88, y: 30 },
  { id: 'ins-25', mistakeId: 'hidden-loop', label: 'Service loop sealed above the rigid duct', zone: 4, x: 26, y: 14 },
];

export const CI_INSPECTION_DRAW = { min: 15, max: 18 } as const;

/* ── Rule-or-Myth interstitials (spec §25) ─────────────────────────────── */
export type CiMyth = { id: string; statement: string; answer: boolean; reveal: string; ruleId?: string };

export const CI_MYTHS: CiMyth[] = [
  { id: 'my-tile', statement: 'All low-voltage cable can simply lie above ceiling tiles.', answer: false, reveal: 'Cable needs its own approved supports — tiles and grid are not made to hold it, and where the electrical code is adopted, laying cable on them is a violation.', ruleId: 'sup-no-ceiling-tile' },
  { id: 'my-neat', statement: 'The neatest-looking bundle is automatically the best installation.', answer: false, reveal: 'Neat does not mean correct. A pretty loom that blocks airflow, strains connectors or makes the rack hard to service is still a defect.', ruleId: 'rack-not-max-tight' },
  { id: 'my-bend', statement: 'Every cable has the same bend-radius requirement.', answer: false, reveal: 'Bend limits are a property of each cable\'s construction — the manufacturer\'s specification governs.', ruleId: 'mech-bend-radius' },
  { id: 'my-plenum', statement: 'Every ceiling cavity is a plenum.', answer: false, reveal: 'A plenum is a space that carries the building\'s moving air. Some ceiling cavities do and some do not, so find out — a guess either way can lead to a wrong installation.', ruleId: 'fire-plenum-not-assumed' },
  { id: 'my-ramp', statement: 'A cable ramp automatically makes any floor crossing acceptable.', answer: false, reveal: 'The protector must suit the loads and the route — exit (egress) and accessibility requirements still apply with a ramp in place.', ruleId: 'floor-ramp-not-magic' },
  { id: 'my-ties', statement: 'All cable ties are forbidden.', answer: false, reveal: 'Ties are a tool. What\'s universal is that restraints must not damage the cable — and project/manufacturer requirements decide the rest.', ruleId: 'mech-ties-not-banned' },
  { id: 'my-distance', statement: 'Power and signal must always be separated by one universal fixed distance.', answer: false, reveal: 'How much noise jumps from power to signal (coupling) depends on level, balancing, shielding, current, geometry and grounding. Some jobs have their own required distance, but no single number fits every job.', ruleId: 'emi-no-universal-distance' },
  { id: 'my-mfr', statement: 'The cable manufacturer\'s specification can affect the installation method.', answer: true, reveal: 'The specification usually decides the method — bend, tension, support and environment limits are the manufacturer\'s numbers for that cable.', ruleId: 'mech-bend-radius' },
  { id: 'my-caulk', statement: 'Firestop material can be selected solely because its tube says "fire rated."', answer: false, reveal: 'The label alone is never enough: firestopping is a tested, LISTED SYSTEM matched to the wall or floor assembly and to what passes through it — not a product off a shelf.', ruleId: 'fire-system-not-sealant' },
  { id: 'my-lv', statement: '"Low voltage" means the installation is unregulated.', answer: false, reveal: 'Spaces, supports, penetrations and workplaces all carry requirements that apply no matter how low the voltage is.', ruleId: 'plan-environment' },
];

/* ── Final knowledge check (spec §41/§42) — scenario judgment items ─────── */
export type CiQuizItem = CheckSpec & { id: string; ruleId?: string };

export const CI_QUIZ_BANK: CiQuizItem[] = [
  {
    id: 'q-wall',
    question: 'The drawing does not say whether this wall is fire-rated. Before routing cable through it, the installer should…',
    options: [
      'Verify the assembly and project requirements before creating the penetration',
      'Go through the wall wherever the route is shortest',
      'Drill now and add generic fire sealant later',
      'Use the nearest existing penetration regardless of its listing',
    ],
    correctIdx: 0,
    why: {
      1: 'The shortest route may go through a rated wall; that changes what the hole needs.',
      2: 'Generic sealant is not a tested firestop system. The right one depends on the wall.',
      3: 'An existing hole is listed for what is in it now, not for your extra cable.',
    },
    reveal: 'When the assembly is unknown, stop and verify. Never guess about life-safety construction, and use an existing penetration only within its listed system.',
    wrongHint: 'What do you actually know about this wall right now?',
    ruleId: 'wall-verify-assembly',
  },
  {
    id: 'q-bend',
    question: 'You\'re about to route a fiber trunk around a tight column. What should you do FIRST?',
    options: [
      'Check this cable\'s specified minimum bend radius',
      'Apply the universal 4× rule every cable uses',
      'Bend it until it looks stressed, then back off',
      'Fiber can\'t be bent — abandon the route',
    ],
    correctIdx: 0,
    why: {
      1: 'There is no universal rule; each cable has its own limit on its spec sheet.',
      2: 'Fiber can be damaged long before it looks stressed. Read the limit first.',
      3: 'Fiber bends fine within its limit. The column is not the end of the route.',
    },
    reveal: 'Bend limits belong to the specific cable, so always check its specification first. Standards give defaults for some types, but no one ratio fits every cable.',
    ruleId: 'mech-bend-radius',
  },
  {
    id: 'q-authority-sep',
    question: '"Cross power and signal near perpendicular instead of running them closely parallel." That guidance is best classified as…',
    options: [
      'Professional engineering practice',
      'A universal electrical-code clause',
      'A manufacturer requirement for all cables',
      'Folklore with no basis',
    ],
    correctIdx: 0,
    why: {
      1: 'No code clause states it this way. Think about who gives this kind of advice.',
      2: 'A manufacturer speaks for its own product, not for every cable.',
      3: 'It has a real basis: crossing at an angle couples far less noise than running side by side.',
    },
    reveal: 'It\'s sound coupling-reduction practice. It only becomes a "requirement" when a standard, project or manufacturer specifies it for the scenario.',
    ruleId: 'emi-parallel-exposure',
  },
  {
    id: 'q-support',
    question: 'The sprinkler main runs exactly where your cable needs to go. You should…',
    options: [
      'Install purpose-built supports anchored to structure',
      'Tie the cable to the sprinkler pipe neatly',
      'Rest the cable on the ceiling grid instead',
      'Drape it over the duct — it\'s only temporary-ish',
    ],
    correctIdx: 0,
    why: {
      1: 'Sprinkler pipe is another trade’s system, not a cable support.',
      2: 'A ceiling grid holds tiles; it is not rated to carry cable.',
      3: 'Ducts are not supports either, temporary or not.',
    },
    reveal: 'Other systems are not cable supports outside a few narrow code exceptions — and life-safety systems never are. Purpose-built supports exist for exactly this.',
    ruleId: 'sup-purpose-built',
  },
  {
    id: 'q-strain',
    question: 'A heavy multipair hangs off the back of a DSP with no support. The primary problem is…',
    options: [
      'The termination is carrying the cable\'s weight',
      'The cable is the wrong color',
      'It\'s too visible',
      'Nothing, if the connector clicked in',
    ],
    correctIdx: 0,
    why: {
      1: 'Color is about identification; nothing here is about color.',
      2: 'Being visible is not the problem. Look at what holds the cable’s weight.',
      3: 'A click proves the connector is seated, not that it should hold the cable up.',
    },
    reveal: 'Connectors are made to carry signal, not weight. Support the cable just before the termination, and leave a little slack so that nothing pulls on it.',
    ruleId: 'mech-strain-relief',
  },
  {
    id: 'q-tie',
    question: 'A tie has squeezed a Cat6 bundle into an oval. What does that tell you?',
    options: [
      'The tie is crushing the pairs — redo it gently',
      'Good — tighter is always more professional',
      'Fine as long as the tie doesn\'t snap',
      'Only a problem for fiber',
    ],
    correctIdx: 0,
    why: {
      1: 'Tighter crushes the pairs inside; the jacket turning oval is the warning.',
      2: 'A tie that does not snap can still deform every pair it squeezes.',
      3: 'Copper pairs are damaged by crushing too; Cat6 depends on its geometry.',
    },
    reveal: 'When twisted pairs are squeezed out of shape, the cable is damaged. A tie should support and organize the bundle, and never crush it.',
    ruleId: 'mech-restraint-tension',
  },
  {
    id: 'q-aisle',
    question: 'Tonight\'s snake must reach FOH. The main audience aisle is the shortest path. What do you do?',
    options: [
      'Route around the perimeter; protect the one crossing you need',
      'Ramp the whole aisle — ramps make it fine',
      'Run it bare and gaff a "watch your step" sign',
      'Refuse to run FOH cable at all',
    ],
    correctIdx: 0,
    why: {
      1: 'Ramps across the main aisle still sit in the exit path. Look for a route around.',
      2: 'A sign does not stop people from tripping in the dark.',
      3: 'FOH needs the snake; the job is to route it safely, not to refuse.',
    },
    reveal: 'Walking and egress routes stay clear. Protectors are for the deliberate, suitable crossing — not for turning an aisle into a cable pathway.',
    ruleId: 'floor-walkways',
  },
  {
    id: 'q-plenum',
    question: 'Above this corridor, the ceiling cavity carries return air. What does that mean for your cable?',
    options: [
      'Verify what cable the space allows',
      'Nothing — ceilings are ceilings',
      'Only fiber may enter',
      'Any cable is fine if supported',
    ],
    correctIdx: 0,
    why: {
      1: 'Air-handling spaces are where the rules change. Look at how the air moves here.',
      2: 'Copper can be fine with the right rating; it is about the cable’s rating, not its type.',
      3: 'Support is one question; the cable’s rating for the space is another.',
    },
    reveal: 'Where the code is adopted, air-handling spaces have rules about what may be installed in them. Identify the space, then choose materials.',
    ruleId: 'fire-plenum-not-assumed',
  },
  {
    id: 'q-label',
    question: 'A tech had to swap one failed line in a 48-point patch field. What made it a 5-minute job?',
    options: [
      'Unique labels at both ends, matching the schedule',
      'All the cables being the same color',
      'Extra-tight dressing',
      'Memorizing the rack',
    ],
    correctIdx: 0,
    why: {
      1: 'Same-colored cables are the very problem: nothing tells them apart.',
      2: 'Tight dressing makes a single line harder to pull, not easier.',
      3: 'Memory leaves with the person. The next tech has never seen this rack.',
    },
    reveal: 'Clear labels and matching records make every line traceable. That is what labeling standards are for.',
    ruleId: 'label-both-ends',
  },
  {
    id: 'q-slack',
    question: 'How much service slack should a run get?',
    options: [
      'A planned amount, sized to the service need, stored accessibly',
      'Always exactly the same length — that\'s the standard',
      'None — slack is waste',
      'As much as fits — more is safer',
    ],
    correctIdx: 0,
    why: {
      1: 'Different runs need different slack; one fixed length is not a standard.',
      2: 'With no slack, the first repair means a new cable.',
      3: 'Too much slack becomes a pile that blocks access and airflow.',
    },
    reveal: 'Slack is a design decision, not a constant: enough to service and re-terminate, stored deliberately, never an obstructing pile.',
    ruleId: 'slack-intentional',
  },
  {
    id: 'q-authority-mfr',
    question: 'The installed J-hook system\'s instructions specify its maximum spacing at your load. That number is…',
    options: [
      'A manufacturer requirement for this system',
      'A myth to ignore',
      'A U.S. federal law for all hooks',
      'Optional if the run looks tight',
    ],
    correctIdx: 0,
    why: {
      1: 'If you ignore the system’s own instructions, its load rating no longer applies.',
      2: 'It comes from the product’s instructions, not from a federal law.',
      3: 'A tight look is no proof; overloaded hooks sag and fail later.',
    },
    reveal: 'Support spacing comes from the support system\'s documentation plus the applicable installation standard — that\'s why the support-spacing exercises gave you the spec first.',
    ruleId: 'sup-spacing-mfr',
  },
  {
    id: 'q-rack-air',
    question: 'The prettiest place to dress the loom is straight across the amplifier\'s intake. You…',
    options: [
      'Re-route it: cooling airflow beats looks',
      'Dress it there — symmetry wins',
      'Add a second loom to balance it',
      'Remove the amp\'s fans for clearance',
    ],
    correctIdx: 0,
    why: {
      1: 'Symmetry looks good; a blocked intake overheats the amplifier.',
      2: 'A second loom adds more blockage, not less.',
      3: 'Removing cooling is never the answer to a cable route.',
    },
    reveal: 'Thermal requirements come from the equipment manufacturer; good rack practice keeps the cooling plan intact. Neat does not mean correct.',
    ruleId: 'rack-airflow',
  },
  {
    id: 'q-doorway',
    question: 'A cable must get past an active doorway for a two-day event. What is an acceptable plan?',
    options: [
      'Protect a proper crossing or route around; never pinch it',
      'Close the door on it gently — it\'s only two days',
      'Staple it across the frame',
      'Any solution, since temporary means unregulated',
    ],
    correctIdx: 0,
    why: {
      1: 'A door closing on the cable crushes it every time, gently or not.',
      2: 'Staples pierce or crush the jacket and leave a trip line.',
      3: 'Temporary work still has to be safe for the people walking through.',
    },
    reveal: 'A busy door opens and closes again and again, and workplace rules apply to temporary work too. Temporary work changes the solutions, not the standard of care.',
    ruleId: 'wall-doorway',
  },
  {
    id: 'q-incomplete',
    question: 'An exercise asks you to space supports but gives no system specification. The professional response is…',
    options: [
      'Find the missing support criteria first',
      'Use the spacing you saw online once',
      'Space by eye; it\'s all the same',
      'Skip supports entirely',
    ],
    correctIdx: 0,
    why: {
      1: 'Spacing from another system tells you nothing about this one.',
      2: 'Spacing by eye ignores the load the supports must carry.',
      3: 'Unsupported cable sags, strains its terminations and fails.',
    },
    reveal: 'Noticing that information is MISSING is part of the job. The spacing rules come from the support manufacturer and the applicable standard.',
    ruleId: 'sup-spacing-mfr',
  },
  {
    id: 'q-docs',
    question: 'After swapping a run to a new port, the last professional step is…',
    options: [
      'Update the labels and records to match reality',
      'Nothing — the electrons know the way',
      'Remove the labels so no one is misled',
      'Email someone, eventually',
    ],
    correctIdx: 0,
    why: {
      1: 'The records are how the next person finds the line. They have to match.',
      2: 'No labels at all is worse than old ones; update them instead.',
      3: '“Eventually” lets the records drift from reality.',
    },
    reveal: 'Records that do not match the wall send the next tech to the wrong place. When a cable moves, update its records too.',
    ruleId: 'label-docs-match',
  },
];

export const CI_QUIZ_DRAW = 10;
