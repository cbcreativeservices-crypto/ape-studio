/**
 * significantChangeGate(featureKey) — does a parent's OK stand between a
 * Texas minor and a NEW feature? (SB 2420 Sec. 121.053; owner go 2026-11-28.)
 * The decision is significantChangeMap.ts (pure); the list there ships EMPTY,
 * so in 1.0.1 every key is 'not_applicable' without a single native call.
 *
 * WHERE THE ANSWERS LIVE: Apple's parent answers in the native module's
 * memory, everything else in this module's memory, for the app session only.
 * Never on the server, never stored, never in telemetry (guard test).
 *
 * NOT CACHED: the consent state is read again on every ask (no sheet: Apple's
 * requiredRegulatoryFeatures, Google's checkAgeSignals), so a parent's yes
 * opens the feature the next time it is tapped. A read that fails or takes
 * too long is 'not_applicable' — the feature opens, today's behaviour.
 *
 * LAZY: the native module is required on the first listed ask, never at app
 * start (start graph cap 260).
 */
import { storeAgeBand } from './storeAge.ts';
import {
  SIGNIFICANT_CHANGES,
  decideSignificantChange,
  findSignificantChange,
  type ChangeDecision,
  type ChangeGate,
  type SignificantChange,
} from './significantChangeMap.ts';
import type { StoreAgeBand } from './storeAgeMap.ts';
import { registerLocalStoreReset } from '../storage/localStoreRegistry.ts';

export type { ChangeGate } from './significantChangeMap.ts';

type ChangeNative = {
  significantChangeState(): Promise<unknown>;
  askSignificantChange(description: string): Promise<unknown>;
  acknowledgeSignificantChange(description: string): Promise<unknown>;
};

/** A consent read has no sheet; a stuck one ends as 'not_applicable'. */
export const CHANGE_STATE_TIMEOUT_MS = 15_000;
/** Apple's own sheets wait on a person. */
export const CHANGE_SHEET_TIMEOUT_MS = 120_000;

const NOT_APPLICABLE: ChangeDecision = { gate: 'not_applicable', canAsk: false, acknowledge: false };

function bounded<T>(p: Promise<T>, ms: number, fallback: T): Promise<T> {
  return new Promise<T>((resolve) => {
    const t = setTimeout(() => resolve(fallback), ms);
    p.then(
      (v) => {
        clearTimeout(t);
        resolve(v);
      },
      () => {
        clearTimeout(t);
        resolve(fallback);
      },
    );
  });
}

export type SignificantChangeGate = {
  detail(featureKey: string): Promise<ChangeDecision>;
  gate(featureKey: string): Promise<ChangeGate>;
  /** iOS: send a parent the request. True only when Apple says it was sent. */
  ask(featureKey: string): Promise<boolean>;
  reset(): void;
};

export function createSignificantChangeGate(deps: {
  list: () => readonly SignificantChange[];
  band: () => Promise<StoreAgeBand>;
  load: () => ChangeNative | null;
  stateTimeoutMs?: number;
  sheetTimeoutMs?: number;
}): SignificantChangeGate {
  const stateMs = deps.stateTimeoutMs ?? CHANGE_STATE_TIMEOUT_MS;
  const sheetMs = deps.sheetTimeoutMs ?? CHANGE_SHEET_TIMEOUT_MS;
  /** Adult acknowledgements shown this session (by key). */
  let acknowledged = new Set<string>();

  const native = (): ChangeNative | null => {
    try {
      return deps.load();
    } catch {
      return null;
    }
  };

  const detail = async (featureKey: string): Promise<ChangeDecision> => {
    // Not listed: decided before anything is read. The 1.0.1 list is empty.
    const change = findSignificantChange(featureKey, deps.list());
    if (!change) return NOT_APPLICABLE;
    const band = await bounded(deps.band(), stateMs + sheetMs, 'unknown' as StoreAgeBand);
    if (band === 'unknown') return NOT_APPLICABLE;
    const n = native();
    if (!n) return NOT_APPLICABLE;
    const raw = await bounded(Promise.resolve().then(() => n.significantChangeState()), stateMs, null);
    const d = decideSignificantChange(change, band, raw);
    if (d.acknowledge && !acknowledged.has(change.key)) {
      acknowledged.add(change.key);
      await bounded(Promise.resolve().then(() => n.acknowledgeSignificantChange(change.description)), sheetMs, null);
    }
    return d;
  };

  return {
    detail,
    gate: async (featureKey) => (await detail(featureKey)).gate,
    async ask(featureKey) {
      const change = findSignificantChange(featureKey, deps.list());
      const n = change ? native() : null;
      if (!change || !n) return false;
      const raw = await bounded(Promise.resolve().then(() => n.askSignificantChange(change.description)), sheetMs, null);
      return !!raw && typeof raw === 'object' && (raw as Record<string, unknown>).kind === 'sent';
    },
    reset() {
      acknowledged = new Set();
    },
  };
}

const gateInstance = createSignificantChangeGate({
  list: () => SIGNIFICANT_CHANGES,
  band: storeAgeBand,
  load: () => {
    const m = require('../../../modules/ape-age-signal') as typeof import('../../../modules/ape-age-signal');
    if (!m.isAvailable()) return null;
    return {
      significantChangeState: m.significantChangeState,
      askSignificantChange: m.askSignificantChange,
      acknowledgeSignificantChange: m.acknowledgeSignificantChange,
    };
  },
});

/** 'open' | 'pending' | 'declined' | 'not_applicable'. Only 'pending' and
 *  'declined' keep a feature closed (isChangeClosed). */
export function significantChangeGate(featureKey: string): Promise<ChangeGate> {
  return gateInstance.gate(featureKey);
}

/** The gate plus whether a request can be sent here (iOS). */
export function significantChangeDetail(featureKey: string): Promise<ChangeDecision> {
  return gateInstance.detail(featureKey);
}

/** iOS: Apple's sheet to send a parent the request. */
export function askParentToApprove(featureKey: string): Promise<boolean> {
  return gateInstance.ask(featureKey);
}

/** The account wipe: nothing kept for the next person on this phone. */
export function resetSignificantChangeSession(): void {
  gateInstance.reset();
}
registerLocalStoreReset(resetSignificantChangeSession);
