/**
 * ape-age-signal — the store's age signal, for the Texas App Store
 * Accountability Act (SB 2420) age gates (owner go 2026-11-27, 1.0.1).
 *
 * iOS: Apple's Declared Age Range framework (AgeRangeService). Android: the
 * Google Play Age Signals API (com.google.android.play:age-signals). Both
 * native halves answer with a small plain map (the RAW answer); the mapping
 * to adult / teen / child / unknown is pure JS in
 * src/features/age/storeAgeMap.ts so every case is unit-tested.
 *
 * Gate contract (as ape-optical / ape-dsp): `isAvailable()` is FALSE on web,
 * in Expo Go and on every binary built before this module shipped. The app
 * then reads 'unknown', which keeps today's self-confirmation exactly.
 *
 * ⚠️ NATIVE: this module changes the native fingerprint. It ships only in a
 * store build, never in an OTA update.
 *
 * PRIVACY (Sec. 121.055): the native halves ask only for the age RANGE, never
 * the install id, and return nothing else. Nothing here writes to storage or
 * the network. The JS side keeps the band in memory for the session only.
 */
import { requireOptionalNativeModule } from 'expo-modules-core';

type AgeSignalNative = {
  moduleVersion(): number;
  /** Resolves (never rejects) with the platform's raw answer. */
  requestAgeSignal(): Promise<Record<string, unknown>>;
  /* ── Significant change (moduleVersion 2, owner go 2026-11-28) ── */
  /** iOS: requiredRegulatoryFeatures + parents' answers heard this session.
   *  Android: the age flow + significantChangeStatus / approval date. */
  significantChangeState?(): Promise<Record<string, unknown>>;
  /** iOS 26.2+: PermissionKit's sheet to send a parent the request. */
  askSignificantChange?(description: string): Promise<Record<string, unknown>>;
  /** iOS 26.4+: the system acknowledgement sheet (adult notice). */
  acknowledgeSignificantChange?(description: string): Promise<Record<string, unknown>>;
};

const native = requireOptionalNativeModule<AgeSignalNative>('ApeAgeSignal');

export function isAvailable(): boolean {
  return native != null;
}

export function moduleVersion(): number {
  return native ? native.moduleVersion() : 0;
}

/** The raw answer, or null when the module is not in this binary. */
export async function requestAgeSignal(): Promise<Record<string, unknown> | null> {
  if (!native) return null;
  return native.requestAgeSignal();
}

/* ── Significant change (owner go 2026-11-28) ─────────────────────────────
 * Each resolves (never rejects) with a raw answer, or null when this binary
 * has no such function. src/features/age/significantChangeMap.ts maps them. */

export async function significantChangeState(): Promise<Record<string, unknown> | null> {
  if (!native || typeof native.significantChangeState !== 'function') return null;
  return native.significantChangeState();
}

export async function askSignificantChange(description: string): Promise<Record<string, unknown> | null> {
  if (!native || typeof native.askSignificantChange !== 'function') return null;
  return native.askSignificantChange(description);
}

export async function acknowledgeSignificantChange(description: string): Promise<Record<string, unknown> | null> {
  if (!native || typeof native.acknowledgeSignificantChange !== 'function') return null;
  return native.acknowledgeSignificantChange(description);
}
