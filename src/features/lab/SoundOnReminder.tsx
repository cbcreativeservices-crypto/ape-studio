/**
 * "First lesson in audio": never assume a system is ready, or that its sound is off (owner 2026-12-30, the
 * owner's pick of the wording; copy in SCREEN_INTROS). Shown once in each of three labs, on the first open:
 * Signal Chain Builder, Gain Staging and Sound Systems. Never a repeat, never anywhere else.
 *
 * It comes LAST: after the lab's glossary term and its intro card, never over another popup or a members-only
 * preview, and never while one is still fading out (iOS refuses that Modal; see ProNoteIntro). useScreenIntro
 * keeps it quiet in Low-Light and marks it seen only when it is closed, so a wait never uses it up.
 */
import { useEffect, useRef, useState } from 'react';
import { rootModalHoldMs, useModalHostOpen } from '../../components/DimModal';
import { IntroSheet, useScreenIntro } from '../intro/ScreenIntroOverlay';
import { isIntroCardOwed, isScreenWorkUnderway, type IntroKey } from '../intro/screenIntros';
import { useLabPreview } from './labPreviewStore';

export type SoundReminderKey = Extract<IntroKey, `soundReminder${string}`>;
const LOOK_AGAIN_MS = 500;

export function SoundOnReminder({ introKey }: { introKey: SoundReminderKey }) {
  const { visible, dismiss } = useScreenIntro(introKey);
  const previewActive = useLabPreview().active;
  const otherOpen = useModalHostOpen();
  const [up, setUp] = useState(false);
  const [look, setLook] = useState(0);
  const openRef = useRef(otherOpen);
  openRef.current = otherOpen;
  const due = visible && !previewActive;
  useEffect(() => {
    if (!due) {
      setUp(false);
      return undefined;
    }
    if (up) return undefined;
    const t = setTimeout(() => {
      if (!openRef.current && !isIntroCardOwed() && !isScreenWorkUnderway() && rootModalHoldMs() <= 0) setUp(true);
      else setLook((n) => n + 1);
    }, LOOK_AGAIN_MS);
    return () => clearTimeout(t);
  }, [due, up, look]);
  return due && up ? <IntroSheet introKey={introKey} onDismiss={dismiss} /> : null;
}
