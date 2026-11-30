/**
 * Wave 1 (owner go 2026-11-29): each effect lab's walk lives in its own file
 * here (builder guide: Downloads/2026-11-29_WALKTHROUGH_LESSONS_AND_BUILDER_GUIDE.md,
 * rulebook docs/walkthrough/CALLOUT_RULEBOOK.md), so builders never share a file.
 *
 * The lab's GUIDED STEPS (content.ts) stay the one source of the words a
 * student reads (do / notice / why), word for word; a walk file adds only the
 * WIRING (done rule, anchors, tap targets, requires, keep, doneLine, walkDo),
 * by step position. Delay keeps its wiring inline in content.ts.
 */
import { LAB_LESSONS } from '../../../features/lab/guidedLessons/content';
import type { LabId } from '../../../features/lab/guidedLessons/types';
import type { StepWiring, WalkStep } from '../../../features/lab/walkthrough/types';

/** One entry per guided step, in order (null = no wiring: a NEXT step). */
export function stepsWith(labId: LabId, wiring: readonly (StepWiring | null)[]): WalkStep[] {
  const steps = LAB_LESSONS[labId].steps ?? [];
  if (wiring.length !== steps.length) {
    throw new Error(`${labId}: ${wiring.length} wiring entries for ${steps.length} guided steps`);
  }
  return steps.map((s, i) => {
    const w = wiring[i] ?? {};
    const merged = { ...s, ...w };
    return { ...merged, id: merged.id ?? `${labId}.step${i + 1}`, ...(merged.walkDo ? { do: merged.walkDo } : null) };
  });
}
