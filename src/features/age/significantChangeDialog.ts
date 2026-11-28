/**
 * openSignificantFeature(featureKey, open) — the one way a screen opens a
 * feature listed as a SIGNIFICANT CHANGE (significantChangeMap.ts; owner go
 * 2026-11-28). Not listed, or not applicable to this person: `open()` runs,
 * exactly as today. Closed for a minor ('pending' / 'declined'): a short
 * popup says why; on iOS its button sends a parent the request through
 * Apple's own sheet.
 *
 *   const go = useLatchedPress(() => openSignificantFeature('lab:grounding-safety', () => navigation.navigate('GroundingLab')));
 *
 * Only a yes/no-shaped decision reaches here; nothing about age or consent is
 * sent, stored or logged.
 */
import { confirmDialog, notify } from '../../lib/confirm';
import { createInFlightLatch } from '../../lib/latch';
import { askParentToApprove, significantChangeDetail } from './significantChange';
import {
  CHANGE_NOT_NOW,
  CHANGE_NOT_SENT,
  CHANGE_NOT_SENT_TITLE,
  CHANGE_SENT,
  CHANGE_SENT_TITLE,
  significantChangeWords,
} from './significantChangeMap';

/** One open at a time, and one request at a time (a double tap is one sheet). */
const openLatch = createInFlightLatch();
const askLatch = createInFlightLatch();

export async function openSignificantFeature(featureKey: string, open: () => void): Promise<void> {
  await openLatch.run(async () => {
    const d = await significantChangeDetail(featureKey);
    const words = significantChangeWords(d);
    if (!words) {
      open();
      return;
    }
    if (!words.button) {
      notify(words.title, words.text);
      return;
    }
    confirmDialog(
      words.title,
      words.text,
      words.button,
      () =>
        void askLatch.run(async () => {
          const sent = await askParentToApprove(featureKey);
          if (sent) notify(CHANGE_SENT_TITLE, CHANGE_SENT);
          else notify(CHANGE_NOT_SENT_TITLE, CHANGE_NOT_SENT);
        }),
      // Apple's sheet cannot present while this dialog is still fading.
      { cancelText: CHANGE_NOT_NOW, opensModalScreen: true },
    );
  });
}
