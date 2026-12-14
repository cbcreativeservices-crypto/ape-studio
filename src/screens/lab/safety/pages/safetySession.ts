/**
 * The lab screen's own record of what was passed in this visit, handed down to
 * the pages (code audit S-C-001 / S-C-002, 2026-12-14; engine/sessionUnits).
 * SafetyLabScreen provides one for as long as it is mounted. A page drawn
 * without the lab screen around it gets null and keeps its passes in its own
 * state, exactly as before.
 */
import { createContext, useContext } from 'react';
import type { SafetySession } from '../engine/sessionUnits';

export const SafetySessionContext = createContext<SafetySession | null>(null);

export function useSafetySession(): SafetySession | null {
  return useContext(SafetySessionContext);
}
