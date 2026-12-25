/**
 * Cable Dressing & Installation Lab — COMMON MISTAKES LIBRARY (spec §46).
 *
 * Reusable defect objects shared by the module find-the-problems exercises and
 * the final inspection. Feedback follows the three-level rhythm: shortFeedback
 * (immediate), the linked rule's whyText (WHY), and the rule's sources
 * (SOURCE). Severity drives the score engine's critical-weighting.
 */
import { type CiSeverity, ruleById } from './rules';

export type CiMistakeCategory =
  | 'safety'
  | 'support'
  | 'routing'
  | 'mechanical'
  | 'signal'
  | 'fire'
  | 'labeling'
  | 'serviceability';

export type CiMistake = {
  id: string;
  name: string;
  category: CiMistakeCategory;
  severity: CiSeverity;
  shortFeedback: string;
  correction: string;
  /** Rule carrying the WHY + sources. */
  ruleId: string;
};

export const CI_MISTAKES: CiMistake[] = [
  { id: 'unsupported-span', name: 'Unsupported cable span', category: 'support', severity: 'major', shortFeedback: 'This run is holding up its own weight — nothing supports it along the span.', correction: 'Add approved supports along the open span, spaced to the support system\'s criteria.', ruleId: 'ceil-span-sag' },
  { id: 'on-ceiling-tile', name: 'Cable lying on ceiling tile', category: 'support', severity: 'critical', shortFeedback: 'Cable is resting on the tile — tiles are a finish, not a pathway.', correction: 'Lift the cable off the tiles and onto independent approved supports.', ruleId: 'sup-no-ceiling-tile' },
  { id: 'foreign-support', name: 'Supported by unrelated utility', category: 'support', severity: 'critical', shortFeedback: 'That pipe, duct, conduit or fixture belongs to another system — it is not a cable support.', correction: 'Move the cable off the other system and onto purpose-built supports anchored to structure.', ruleId: 'sup-purpose-built' },
  { id: 'sharp-bend', name: 'Excessive bend', category: 'mechanical', severity: 'major', shortFeedback: 'This bend is tighter than the cable\'s specified minimum radius.', correction: 'Ease the bend or re-form the route to meet the spec.', ruleId: 'mech-bend-radius' },
  { id: 'crushed-by-tie', name: 'Restraint crushing the bundle', category: 'mechanical', severity: 'major', shortFeedback: 'The restraint is so tight that it has crushed the bundle out of shape, which can damage the cables inside.', correction: 'Refit the restraint so it holds the bundle without crushing it.', ruleId: 'mech-restraint-tension' },
  { id: 'door-pinch', name: 'Cable pinched in doorway', category: 'safety', severity: 'major', shortFeedback: 'The door is closing on this cable.', correction: 'Reroute via a pathway, or protect a temporary threshold crossing properly.', ruleId: 'wall-doorway' },
  { id: 'connector-strain', name: 'Connector carrying cable weight', category: 'mechanical', severity: 'major', shortFeedback: 'The termination is the support here — weight hangs on the connector.', correction: 'Support the cable just before the termination, and leave enough slack that nothing pulls on the connector.', ruleId: 'mech-strain-relief' },
  { id: 'bad-floor-crossing', name: 'Poor floor crossing', category: 'safety', severity: 'critical', shortFeedback: 'This run crosses a walking route unprotected.', correction: 'Route the cable clear of the walkway, or fit a protector suited to foot traffic — exit-route and accessibility rules still apply.', ruleId: 'floor-walkways' },
  { id: 'traffic-exposure', name: 'Unprotected traffic exposure', category: 'safety', severity: 'major', shortFeedback: 'Casters/carts roll straight over this cable.', correction: 'Use a protector rated for the carts and casters that roll over it, or reroute.', ruleId: 'floor-ramp-not-magic' },
  { id: 'slack-pile', name: 'Excessive unmanaged slack', category: 'serviceability', severity: 'minor', shortFeedback: 'That\'s not a service loop, it\'s a pile.', correction: 'Clear up the pile. Keep only the slack that service needs, and dress it neatly.', ruleId: 'slack-intentional' },
  { id: 'slack-none', name: 'No service slack', category: 'serviceability', severity: 'minor', shortFeedback: 'Zero slack — this can never be re-terminated in place.', correction: 'Add enough slack to re-terminate the cable, where a technician can reach it.', ruleId: 'slack-intentional' },
  { id: 'blocked-access', name: 'Blocked rack/service access', category: 'serviceability', severity: 'major', shortFeedback: 'The dressing blocks the very access a technician needs.', correction: 'Re-route the cables so devices can be removed and connectors reached.', ruleId: 'rack-service-access' },
  { id: 'blocked-vent', name: 'Blocked ventilation', category: 'mechanical', severity: 'major', shortFeedback: 'This bundle crosses a cooling path.', correction: 'Re-route the bundle clear of intakes/exhausts.', ruleId: 'rack-airflow' },
  { id: 'unlabeled', name: 'Unlabeled cable', category: 'labeling', severity: 'major', shortFeedback: 'No identity — no one can tell at a glance what this cable is, so no one can safely disconnect it.', correction: 'Add the missing labels at both ends, using the project scheme, and match them to the records.', ruleId: 'label-both-ends' },
  { id: 'label-mismatch', name: 'Inconsistent label', category: 'labeling', severity: 'minor', shortFeedback: 'The two ends disagree — worse than no label.', correction: 'Correct the label that is wrong, so both ends and the records show the same ID.', ruleId: 'label-scheme-consistent' },
  { id: 'undocumented', name: 'Documentation mismatch', category: 'labeling', severity: 'major', shortFeedback: 'The schedule doesn\'t match what\'s installed.', correction: 'Update the records to match what is installed, or change the install to match the records.', ruleId: 'label-docs-match' },
  { id: 'bad-penetration', name: 'Unapproved penetration', category: 'fire', severity: 'critical', shortFeedback: 'A fire-rated wall or floor was penetrated without a listed firestop system.', correction: 'Install the tested/listed firestop system matching this assembly.', ruleId: 'fire-system-not-sealant' },
  { id: 'unverified-wall', name: 'Unverified assembly', category: 'fire', severity: 'critical', shortFeedback: 'Nobody verified what this wall is before routing through it.', correction: 'Stop and verify the assembly before any more work on this opening, then use the penetration method that assembly requires.', ruleId: 'wall-verify-assembly' },
  { id: 'wrong-space-cable', name: 'Wrong cable for the space', category: 'fire', severity: 'critical', shortFeedback: 'This cable isn\'t rated for the space it passes through.', correction: 'Use cable listed for the space, or reroute.', ruleId: 'plan-environment' },
  { id: 'overfilled-pathway', name: 'Overfilled pathway', category: 'routing', severity: 'major', shortFeedback: 'This pathway is stuffed past its capacity.', correction: 'Move some of the cables to another pathway, so that every pathway stays within its fill limit.', ruleId: 'plan-capacity' },
  { id: 'bad-transition', name: 'Poor pathway transition', category: 'routing', severity: 'minor', shortFeedback: 'The route leaves the pathway over a raw edge / hard corner.', correction: 'Use proper fittings and gentle transitions.', ruleId: 'wall-bushings' },
  { id: 'power-signal-mess', name: 'Unplanned power/signal routing', category: 'signal', severity: 'major', shortFeedback: 'Power and low-level signal are interleaved with no plan.', correction: 'Separate power from signal, keep side-by-side runs short, and make any crossing close to a right angle.', ruleId: 'rack-power-signal-plan' },
  { id: 'jacket-damage', name: 'Damaged jacket', category: 'mechanical', severity: 'major', shortFeedback: 'The jacket is cut/abraded — the damage inside is unknown.', correction: 'Replace the cable or have it professionally repaired, and fix the cause (such as a sharp edge or a pinch).', ruleId: 'mech-edges' },
  { id: 'over-pull', name: 'Pulled past tension', category: 'mechanical', severity: 'major', shortFeedback: 'This run was forced through resistance.', correction: 'Test it; if degraded or in doubt, replace it with a new run pulled within its limits.', ruleId: 'mech-pull-tension' },
  { id: 'bad-rack-entry', name: 'Poor cable entry into rack', category: 'routing', severity: 'minor', shortFeedback: 'Cables dive into the rack over an edge with no management.', correction: 'Bring the cables in through the opening made for them, protected and dressed.', ruleId: 'wall-bushings' },
  { id: 'hidden-loop', name: 'Inaccessible service loop', category: 'serviceability', severity: 'minor', shortFeedback: 'There is slack, but it is sealed where no one can reach it.', correction: 'Move the service loop to a place a technician can reach.', ruleId: 'slack-intentional' },
  { id: 'cord-as-permanent', name: 'Flexible cord used as permanent wiring', category: 'safety', severity: 'critical', shortFeedback: 'A temporary cord is doing a permanent cable\'s job.', correction: 'Replace with approved permanent wiring installed by qualified personnel.', ruleId: 'safety-qualified-electrical' },
];

export const mistakeById = (id: string) => CI_MISTAKES.find((m) => m.id === id);
export const mistakeRule = (m: CiMistake) => ruleById(m.ruleId)!;

export const CI_CATEGORY_META: Record<CiMistakeCategory, { label: string; icon: string }> = {
  safety: { label: 'Safety', icon: '⚠' },
  support: { label: 'Support', icon: '🪝' },
  routing: { label: 'Routing', icon: '↦' },
  mechanical: { label: 'Mechanical', icon: '⚙' },
  signal: { label: 'Signal', icon: '〜' },
  fire: { label: 'Fire / Building', icon: '🔥' },
  labeling: { label: 'Labeling', icon: '🏷' },
  serviceability: { label: 'Serviceability', icon: '🔧' },
};
