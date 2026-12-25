/**
 * Pro Audio Safety Lab — in-lab reference pages (spec §12; DECISIONS S12).
 * Pure data, no React.
 *
 * The spec's copy (American English). The owner accepted S1 to S12 on
 * 2026-12-15 and approved six rewordings here (question T5): principles 5, 7
 * and 10, the checklist items "restricted zones" and "transport", and the
 * note's sentence about marks the page does not have (it has one practice
 * tick). Every other line is the spec's exact wording. Educational reminders
 * only: not a real-site sign-off form, no credential language, no tracking,
 * nothing saved.
 *
 * TEN_PRINCIPLES: `body` is the principle's line; `title` is a short label for
 * the list row. PREPRODUCTION_CHECKLIST: the before / during / after items,
 * one per line.
 */

export const TEN_PRINCIPLES: { id: string; title: string; body: string }[] = [
  { id: 'p01_people_first', title: 'People first', body: 'People come before equipment and production.' },
  { id: 'p02_hearing', title: 'Hearing', body: 'Protect your hearing and the hearing of others.' },
  { id: 'p03_electrical', title: 'Electrical safety devices', body: 'Never defeat an electrical safety device.' },
  { id: 'p04_inspect', title: 'Inspect', body: 'Inspect equipment before using it.' },
  { id: 'p05_lift', title: 'Lifting', body: 'Plan every lift, and use handling aids or more people.' },
  { id: 'p06_exits', title: 'Walkways and exits', body: 'Keep walkways and emergency exits clear.' },
  { id: 'p07_suspended', title: 'Suspended loads', body: 'Never work beneath a suspended load whose attachment or approval you cannot confirm.' },
  { id: 'p08_training', title: 'Training and qualifications', body: 'Work within your training and qualifications.' },
  { id: 'p09_communicate', title: 'Communicate', body: 'Communicate hazards before they become incidents.' },
  {
    id: 'p10_stop',
    title: 'Stop unsafe work',
    body: 'When conditions are unsafe, stop, and correct them only through appropriate, authorized action.',
  },
];

/** Footer for the principles page (spec §12): brand line plus the short note. No credential language. */
export const TEN_PRINCIPLES_FOOTER = {
  brand: 'Pro Audio Training Academy | Knowledge, Safety, Teamwork',
  note: 'Follow your local workplace procedures and the manufacturer\'s instructions.',
};

export const PREPRODUCTION_CHECKLIST: { id: string; section: string; items: { id: string; text: string }[] }[] = [
  {
    id: 'before',
    section: 'Before work',
    items: [
      { id: 'before_responsibilities', text: 'Confirm responsibilities.' },
      { id: 'before_induction', text: 'Complete the site orientation.' },
      { id: 'before_authorized', text: 'Confirm the authorized personnel.' },
      { id: 'before_emergency', text: 'Confirm emergency contacts, the site location, exits and the assembly area.' },
      { id: 'before_weather', text: 'Confirm the weather plan.' },
      { id: 'before_access', text: 'Confirm access routes.' },
      { id: 'before_rigging', text: 'Confirm approved rigging and stands.' },
      { id: 'before_handling', text: 'Confirm handling aids and the team.' },
      { id: 'before_equipment', text: 'Confirm equipment condition and power.' },
      { id: 'before_hearing', text: 'Confirm the hearing exposure and monitoring plan.' },
      { id: 'before_ppe', text: 'Confirm appropriate PPE.' },
      { id: 'before_cables', text: 'Confirm cable routes and accessible passage.' },
      { id: 'before_fire', text: 'Check fire and ventilation concerns.' },
    ],
  },
  {
    id: 'during',
    section: 'During work',
    items: [
      { id: 'during_levels', text: 'Monitor levels.' },
      { id: 'during_conditions', text: 'Monitor changing conditions.' },
      { id: 'during_fatigue', text: 'Watch for fatigue.' },
      { id: 'during_spills', text: 'Watch for spills and keep routes clear.' },
      { id: 'during_zones', text: 'Keep restricted zones in place.' },
      { id: 'during_communicate', text: 'Communicate before changes.' },
      { id: 'during_near_miss', text: 'Respond to near misses.' },
    ],
  },
  {
    id: 'after',
    section: 'After work',
    items: [
      { id: 'after_shutdown', text: 'Carry out a controlled shutdown following approved procedures.' },
      { id: 'after_secure', text: 'Secure equipment and cases.' },
      { id: 'after_loadout', text: 'Coordinate the load-out.' },
      { id: 'after_transport', text: 'Arrange transport with a rested driver.' },
      { id: 'after_report', text: 'Report hazards and follow up.' },
    ],
  },
];

/** Shown with the checklist (spec §12): an item that seems not to apply, or that no one can confirm, never implies safe. */
export const CHECKLIST_NOTE =
  'This checklist is an educational reminder, not a real-site sign-off. A check mark here is for practice only. On a real job, an item that seems not to apply, or that no one can confirm, does not mean there is no hazard. If an item that could cause serious harm is still unconfirmed, hold the work and confirm that item before work goes ahead.';
