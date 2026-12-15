/** One built page in a page group, placed by its lesson number (capstone = 13). */
import { createElement, type ComponentType } from 'react';
import type { PageCtx, PageDef } from '../../kit/PagedLab';

export type GroupPage = { num: number; page: PageDef };

/**
 * GUIDES ON (2026-12-14 audit; Phase 6, owner's go 2026-12-15): the same
 * pages with each page's own guided walk switched on (`walkHost`).
 * IN THE REAL APP THE GUIDES ARE ALWAYS ON: the navigator registers only the
 * two lab ROUTES (GroundingElectricalLabRoute, ProAudioSafetyLabRoute), each
 * of which asks for these pages, and the Labs-menu rows and the deep links
 * open those routes. `#labpreview/<Lab>Guide` (src/dev/webPreviews.tsx,
 * DEV + WEB) asks for them too. Only the dev harness's plain alias
 * (`#labpreview/<Lab>`) still mounts a lab screen with its default, the plain
 * pages, which is how a page is checked without its guide.
 */
export function withGuidePreview(pages: readonly PageDef[]): PageDef[] {
  return pages.map((p) => {
    const Inner = p.Component as ComponentType<{ ctx: PageCtx; walkHost?: boolean }>;
    const Component = ({ ctx }: { ctx: PageCtx }) => createElement(Inner, { ctx, walkHost: true });
    return { ...p, Component };
  });
}
