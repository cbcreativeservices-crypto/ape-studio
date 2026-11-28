/**
 * SIGNIFICANT CHANGE: a parent's OK for a new feature (Texas SB 2420 Sec.
 * 121.053; owner go 2026-11-28). PURE: no React Native, no storage, no
 * network, so every raw answer is unit-tested
 * (test/significantChange_20261128.test.ts).
 *
 * THE LIST. A feature is gated ONLY when it is listed in
 * SIGNIFICANT_CHANGES below. The list ships EMPTY in 1.0.1, so nothing is
 * gated. A later OTA marks a feature with ONE entry, for example:
 *
 *   { key: 'lab:grounding-safety', description: 'Adds the Grounding & Safety lab, a required lesson on electrical safety.', effectiveDate: '2027-01-15' },
 *
 * and the feature's screen opens through openSignificantFeature('lab:grounding-safety', …)
 * (significantChangeDialog.ts). Keep `description` word for word the same as
 * the description reported on the Play Console Age signals page, and
 * `effectiveDate` the same as the effective date reported there.
 *
 * THE GATE: 'open' | 'pending' | 'declined' | 'not_applicable'.
 *   - not listed, an adult, an unknown age, not a covered region, an older
 *     OS, an old binary, web, any error → 'not_applicable': the feature opens
 *     (today's behaviour). 'unknown' NEVER counts as a minor here either.
 *   - a minor (teen / child per the store) with the parent's OK → 'open'.
 *   - a minor still waiting → 'pending'; turned down → 'declined'. The
 *     feature stays closed and the member is told why, kindly.
 *
 * Nothing about age or consent leaves the phone or is kept past the session.
 */
import { AGE_SIGNALS_STATUS, isMinorBand, type StoreAgeBand } from './storeAgeMap.ts';

export type SignificantChange = {
  /** The feature's key, as its screen asks for it (e.g. 'lab:grounding-safety'). */
  key: string;
  /** What changed, in words a parent reads (Apple shows it in the request).
   *  Word for word the same as the Play Console report. */
  description: string;
  /** The effective date reported on the Play Console Age signals page (YYYY-MM-DD). */
  effectiveDate: string;
};

/** ⛔ EMPTY in 1.0.1: nothing is gated. An OTA adds one entry per feature. */
export const SIGNIFICANT_CHANGES: readonly SignificantChange[] = [];

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** A listed, well-formed entry for `key`, or null. A malformed entry gates nothing. */
export function findSignificantChange(
  key: string,
  list: readonly SignificantChange[] = SIGNIFICANT_CHANGES,
): SignificantChange | null {
  const c = list.find((x) => x.key === key);
  if (!c || !c.description.trim() || !DAY.test(c.effectiveDate) || Number.isNaN(Date.parse(c.effectiveDate))) return null;
  return c;
}

export type ChangeGate = 'open' | 'pending' | 'declined' | 'not_applicable';

export type ChangeDecision = {
  gate: ChangeGate;
  /** iOS: the member can send a parent the request (PermissionKit). */
  canAsk: boolean;
  /** iOS: an adult must see Apple's acknowledgement sheet first. */
  acknowledge: boolean;
};

const NOT_APPLICABLE: ChangeDecision = { gate: 'not_applicable', canAsk: false, acknowledge: false };

/** Does a feature stay closed? Only 'pending' and 'declined'. */
export function isChangeClosed(gate: ChangeGate): boolean {
  return gate === 'pending' || gate === 'declined';
}

/* ── Google: SignificantChangeStatus (Play Age Signals 0.0.6) ─────────── */

/** com.google.android.play.agesignals.model.SignificantChangeStatus */
export const SIGNIFICANT_CHANGE_STATUS = { UNSPECIFIED: 0, APPROVED: 1, PENDING: 2, DECLINED: 3 } as const;

/** The calendar day of a Play date stamp. Google sends a Date for a day; the
 *  12 h shift lands any time-zone midnight on its own day in UTC. */
function dayOf(ms: number): string {
  return new Date(ms + 12 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/**
 * Google keeps ONE status for the app: APPROVED = the most recent change and
 * all before it; PENDING / DECLINED = one or more not approved. The approval
 * date is the effective date of the most recent APPROVED change: every change
 * effective on or before it is approved. So a listed change is open when its
 * effective date is on or before that date. No status = unsupervised, or no
 * change reported in Play Console yet → not applicable.
 */
function androidGate(change: SignificantChange, raw: Record<string, unknown>): ChangeGate {
  if (raw.kind !== 'result' || raw.accessStatus !== AGE_SIGNALS_STATUS.SHARED) return 'not_applicable';
  const status = raw.changeStatus;
  const at = raw.changeApprovedAt;
  const covered = typeof at === 'number' && Number.isFinite(at) && dayOf(at) >= change.effectiveDate;
  switch (status) {
    case SIGNIFICANT_CHANGE_STATUS.APPROVED:
      return 'open';
    case SIGNIFICANT_CHANGE_STATUS.PENDING:
      return covered ? 'open' : 'pending';
    case SIGNIFICANT_CHANGE_STATUS.DECLINED:
      return covered ? 'open' : 'declined';
    default:
      return 'not_applicable';
  }
}

/* ── Apple: RegulatoryFeature + PermissionKit answers ─────────────────── */

/** The parent's answer to THIS change's request, heard this session. */
function iosAnswer(change: SignificantChange, raw: Record<string, unknown>): 'approval' | 'denial' | null {
  const list = Array.isArray(raw.responses) ? raw.responses : [];
  let out: 'approval' | 'denial' | null = null;
  for (const r of list) {
    if (!r || typeof r !== 'object') continue;
    const { description, answer } = r as Record<string, unknown>;
    if (description !== change.description) continue;
    if (answer === 'approval' || answer === 'denial') out = answer;
  }
  return out;
}

/**
 * The one decision. `change` null (not listed) is not applicable before
 * anything is read. `band` is the session's store band (storeAge.ts).
 */
export function decideSignificantChange(
  change: SignificantChange | null,
  band: StoreAgeBand,
  raw: unknown,
): ChangeDecision {
  if (!change || !raw || typeof raw !== 'object') return NOT_APPLICABLE;
  const r = raw as Record<string, unknown>;
  if (r.platform === 'ios') {
    if (r.kind !== 'state') return NOT_APPLICABLE;
    if (band === 'adult') return { ...NOT_APPLICABLE, acknowledge: r.adultNotice === true };
    if (!isMinorBand(band) || r.consentRequired !== true) return NOT_APPLICABLE;
    const answer = iosAnswer(change, r);
    if (answer === 'approval') return { gate: 'open', canAsk: false, acknowledge: false };
    return { gate: answer === 'denial' ? 'declined' : 'pending', canAsk: true, acknowledge: false };
  }
  if (r.platform === 'android') {
    if (!isMinorBand(band)) return NOT_APPLICABLE;
    return { gate: androidGate(change, r), canAsk: false, acknowledge: false };
  }
  return NOT_APPLICABLE;
}

/* ── The words (DRAFT, for the owner's approval) ──────────────────────── */

export const CHANGE_PENDING_TITLE = 'Waiting for a parent’s OK';
export const CHANGE_DECLINED_TITLE = 'Not approved yet';
export const CHANGE_ASK = 'ASK A PARENT';
export const CHANGE_ASK_AGAIN = 'ASK AGAIN';
export const CHANGE_NOT_NOW = 'Not now';

/** iOS, waiting: the member can send the request. */
export const CHANGE_PENDING_IOS =
  'This new part of the app needs a parent or guardian to say yes first, because your app store account is for someone under 18. Tap ASK A PARENT to send them a request. Everything else in the app works as before.';
/** Android, waiting: Google Play asks the parent. */
export const CHANGE_PENDING_ANDROID =
  'This new part of the app needs a parent or guardian to say yes first, because your app store account is for someone under 18. Google Play asks them for you. Everything else in the app works as before.';
export const CHANGE_DECLINED_IOS =
  'A parent or guardian hasn’t said yes to this new part of the app, so it stays closed for now. You can ask them again. Everything else in the app works as before.';
export const CHANGE_DECLINED_ANDROID =
  'A parent or guardian hasn’t said yes to this new part of the app, so it stays closed for now. Everything else in the app works as before.';

export const CHANGE_SENT_TITLE = 'Request sent';
export const CHANGE_SENT = 'This part of the app opens as soon as a parent or guardian says yes.';
export const CHANGE_NOT_SENT_TITLE = 'Not sent';
export const CHANGE_NOT_SENT = 'The request wasn’t sent. You can try again any time.';

export type ChangeWords = { title: string; text: string; button: string | null };

/** The popup for a closed feature; null when the feature opens. */
export function significantChangeWords(d: ChangeDecision): ChangeWords | null {
  if (d.gate === 'pending') {
    return d.canAsk
      ? { title: CHANGE_PENDING_TITLE, text: CHANGE_PENDING_IOS, button: CHANGE_ASK }
      : { title: CHANGE_PENDING_TITLE, text: CHANGE_PENDING_ANDROID, button: null };
  }
  if (d.gate === 'declined') {
    return d.canAsk
      ? { title: CHANGE_DECLINED_TITLE, text: CHANGE_DECLINED_IOS, button: CHANGE_ASK_AGAIN }
      : { title: CHANGE_DECLINED_TITLE, text: CHANGE_DECLINED_ANDROID, button: null };
  }
  return null;
}
